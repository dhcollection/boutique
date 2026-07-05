from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Query, Header
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, BeforeValidator, ConfigDict
from typing import List, Optional, Annotated
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import jwt
import logging
import uuid
import requests
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest,
)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

CATEGORIES = ["hommes", "femmes", "enfants", "accessoires"]

# ---------- Object Storage ----------
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "dh-collection"
storage_key = None
MIME_TYPES = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
              "gif": "image/gif", "webp": "image/webp"}


def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(f"{STORAGE_URL}/objects/{path}",
                        headers={"X-Storage-Key": key, "Content-Type": content_type},
                        data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}",
                        headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


# ---------- Stripe ----------
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")


# ---------- Helpers ----------
PyObjectId = Annotated[str, BeforeValidator(str)]


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email,
               "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def set_auth_cookie(response: Response, token: str):
    response.set_cookie(key="access_token", value=token, httponly=True,
                        secure=False, samesite="lax", max_age=604800, path="/")


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Non authentifié")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="Utilisateur introuvable")
        user["id"] = str(user["_id"])
        user.pop("_id", None)
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expirée")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Accès réservé à l'administrateur")
    return user


# ---------- Models ----------
class RegisterInput(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class ProductInput(BaseModel):
    name: str
    description: str = ""
    price: float
    category: str
    subcategory: str = ""
    image_url: str = ""
    images: List[str] = []
    sizes: List[str] = []
    colors: List[str] = []
    stock: int = 0
    featured: bool = False


class OrderItem(BaseModel):
    product_id: str
    name: str
    price: float
    qty: int
    size: Optional[str] = None
    image_url: Optional[str] = ""


class ShippingInfo(BaseModel):
    full_name: str
    address: str
    city: str
    zip_code: str
    phone: str


class OrderInput(BaseModel):
    items: List[OrderItem]
    shipping: ShippingInfo


class OrderStatusInput(BaseModel):
    status: str


def product_out(doc: dict) -> dict:
    doc["id"] = str(doc["_id"])
    doc.pop("_id", None)
    return doc


# ---------- Auth Routes ----------
@api_router.post("/auth/register")
async def register(input: RegisterInput, response: Response):
    email = input.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Cet email est déjà utilisé")
    doc = {"name": input.name, "email": email,
           "password_hash": hash_password(input.password),
           "role": "customer", "created_at": now_iso()}
    res = await db.users.insert_one(doc)
    uid = str(res.inserted_id)
    set_auth_cookie(response, create_access_token(uid, email))
    return {"id": uid, "name": input.name, "email": email, "role": "customer"}


@api_router.post("/auth/login")
async def login(input: LoginInput, response: Response):
    email = input.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(input.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    uid = str(user["_id"])
    set_auth_cookie(response, create_access_token(uid, email))
    return {"id": uid, "name": user["name"], "email": email, "role": user.get("role", "customer")}


@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"message": "Déconnecté"}


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"id": user["id"], "name": user["name"], "email": user["email"], "role": user.get("role", "customer")}


# ---------- Product Routes ----------
@api_router.get("/products")
async def list_products(category: Optional[str] = None, subcategory: Optional[str] = None,
                        featured: Optional[bool] = None, search: Optional[str] = None):
    q = {}
    if category:
        q["category"] = category
    if subcategory:
        q["subcategory"] = subcategory
    if featured is not None:
        q["featured"] = featured
    if search:
        q["name"] = {"$regex": search, "$options": "i"}
    docs = await db.products.find(q).sort("created_at", -1).to_list(500)
    return [product_out(d) for d in docs]


@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    doc = await db.products.find_one({"_id": ObjectId(product_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Produit introuvable")
    return product_out(doc)


@api_router.post("/products")
async def create_product(input: ProductInput, admin: dict = Depends(require_admin)):
    doc = input.model_dump()
    doc["created_at"] = now_iso()
    res = await db.products.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return doc


@api_router.put("/products/{product_id}")
async def update_product(product_id: str, input: ProductInput, admin: dict = Depends(require_admin)):
    await db.products.update_one({"_id": ObjectId(product_id)}, {"$set": input.model_dump()})
    doc = await db.products.find_one({"_id": ObjectId(product_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Produit introuvable")
    return product_out(doc)


@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(require_admin)):
    await db.products.delete_one({"_id": ObjectId(product_id)})
    return {"message": "Produit supprimé"}


# ---------- Order Routes ----------
@api_router.post("/orders")
async def create_order(input: OrderInput, user: dict = Depends(get_current_user)):
    total = round(sum(i.price * i.qty for i in input.items), 2)
    doc = {"user_id": user["id"], "user_email": user["email"],
           "items": [i.model_dump() for i in input.items],
           "shipping": input.shipping.model_dump(),
           "total": total, "status": "en_attente", "created_at": now_iso()}
    res = await db.orders.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return doc


@api_router.get("/orders")
async def my_orders(user: dict = Depends(get_current_user)):
    docs = await db.orders.find({"user_id": user["id"]}).sort("created_at", -1).to_list(200)
    return [product_out(d) for d in docs]


@api_router.get("/admin/orders")
async def all_orders(admin: dict = Depends(require_admin)):
    docs = await db.orders.find().sort("created_at", -1).to_list(500)
    return [product_out(d) for d in docs]


@api_router.put("/admin/orders/{order_id}")
async def update_order_status(order_id: str, input: OrderStatusInput, admin: dict = Depends(require_admin)):
    await db.orders.update_one({"_id": ObjectId(order_id)}, {"$set": {"status": input.status}})
    doc = await db.orders.find_one({"_id": ObjectId(order_id)})
    return product_out(doc)


@api_router.get("/admin/stats")
async def admin_stats(admin: dict = Depends(require_admin)):
    products = await db.products.count_documents({})
    orders = await db.orders.count_documents({})
    users = await db.users.count_documents({"role": "customer"})
    order_docs = await db.orders.find().to_list(1000)
    revenue = round(sum(o.get("total", 0) for o in order_docs), 2)
    return {"products": products, "orders": orders, "customers": users, "revenue": revenue}


# ---------- Upload & Files ----------
@api_router.post("/upload")
async def upload_image(file: UploadFile = File(...), admin: dict = Depends(require_admin)):
    ext = (file.filename.rsplit(".", 1)[-1] if "." in (file.filename or "") else "bin").lower()
    if ext not in MIME_TYPES:
        raise HTTPException(status_code=400, detail="Format d'image non supporté (jpg, png, webp, gif)")
    path = f"{APP_NAME}/products/{uuid.uuid4()}.{ext}"
    data = await file.read()
    content_type = MIME_TYPES.get(ext, file.content_type or "application/octet-stream")
    result = put_object(path, data, content_type)
    await db.files.insert_one({"storage_path": result["path"], "content_type": content_type,
                               "size": result.get("size"), "is_deleted": False, "created_at": now_iso()})
    return {"path": result["path"], "url": f"/api/files/{result['path']}"}


@api_router.get("/files/{path:path}")
async def serve_file(path: str):
    try:
        data, content_type = get_object(path)
    except Exception:
        raise HTTPException(status_code=404, detail="Fichier introuvable")
    return Response(content=data, media_type=content_type,
                    headers={"Cache-Control": "public, max-age=86400"})


# ---------- Stripe Checkout ----------
class CheckoutInput(BaseModel):
    items: List[OrderItem]
    shipping: ShippingInfo
    origin_url: str


@api_router.post("/checkout/session")
async def create_checkout(input: CheckoutInput, request: Request, user: dict = Depends(get_current_user)):
    if not input.items:
        raise HTTPException(status_code=400, detail="Panier vide")
    # Recompute prices server-side to prevent manipulation
    total = 0.0
    validated_items = []
    for it in input.items:
        prod = await db.products.find_one({"_id": ObjectId(it.product_id)})
        if not prod:
            raise HTTPException(status_code=400, detail="Produit introuvable")
        price = float(prod["price"])
        total += price * it.qty
        validated_items.append({"product_id": it.product_id, "name": prod["name"], "price": price,
                                "qty": it.qty, "size": it.size, "image_url": prod.get("image_url", "")})
    total = round(total, 2)

    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    origin = input.origin_url.rstrip("/")
    success_url = f"{origin}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/checkout"

    order_doc = {"user_id": user["id"], "user_email": user["email"], "items": validated_items,
                 "shipping": input.shipping.model_dump(), "total": total,
                 "status": "en_attente_paiement", "created_at": now_iso()}
    order_res = await db.orders.insert_one(order_doc)
    order_id = str(order_res.inserted_id)

    metadata = {"order_id": order_id, "user_email": user["email"]}
    req = CheckoutSessionRequest(amount=float(total), currency="eur",
                                 success_url=success_url, cancel_url=cancel_url, metadata=metadata)
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(req)

    await db.payment_transactions.insert_one({
        "session_id": session.session_id, "order_id": order_id, "user_email": user["email"],
        "amount": float(total), "currency": "eur", "payment_status": "initiated",
        "status": "initiated", "metadata": metadata, "created_at": now_iso()})
    await db.orders.update_one({"_id": order_res.inserted_id},
                               {"$set": {"session_id": session.session_id}})
    return {"url": session.url, "session_id": session.session_id, "order_id": order_id}


@api_router.get("/checkout/status/{session_id}")
async def checkout_status(session_id: str, request: Request, user: dict = Depends(get_current_user)):
    tx = await db.payment_transactions.find_one({"session_id": session_id})
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction introuvable")
    host_url = str(request.base_url)
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{host_url}api/webhook/stripe")
    status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)

    if tx.get("payment_status") != "paid" and status.payment_status == "paid":
        await db.payment_transactions.update_one({"session_id": session_id},
            {"$set": {"payment_status": "paid", "status": status.status}})
        await db.orders.update_one({"_id": ObjectId(tx["order_id"])}, {"$set": {"status": "payee"}})
    return {"payment_status": status.payment_status, "status": status.status, "order_id": tx.get("order_id")}


@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature")
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY,
                                     webhook_url=f"{str(request.base_url)}api/webhook/stripe")
    try:
        resp = await stripe_checkout.handle_webhook(body, sig)
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        raise HTTPException(status_code=400, detail="Webhook invalide")
    if resp.payment_status == "paid" and resp.session_id:
        tx = await db.payment_transactions.find_one({"session_id": resp.session_id})
        if tx and tx.get("payment_status") != "paid":
            await db.payment_transactions.update_one({"session_id": resp.session_id},
                {"$set": {"payment_status": "paid", "status": "complete"}})
            await db.orders.update_one({"_id": ObjectId(tx["order_id"])}, {"$set": {"status": "payee"}})
    return {"received": True}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000"), "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    # Seed admin
    admin_email = os.environ["ADMIN_EMAIL"].lower()
    admin_pass = os.environ["ADMIN_PASSWORD"]
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({"name": "Admin", "email": admin_email,
                                   "password_hash": hash_password(admin_pass),
                                   "role": "admin", "created_at": now_iso()})
    elif not verify_password(admin_pass, existing["password_hash"]):
        await db.users.update_one({"email": admin_email},
                                  {"$set": {"password_hash": hash_password(admin_pass)}})
    await db.payment_transactions.create_index("session_id")
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")

