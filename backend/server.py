from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, BeforeValidator, ConfigDict
from typing import List, Optional, Annotated
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import jwt
import logging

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
async def list_products(category: Optional[str] = None, featured: Optional[bool] = None,
                        search: Optional[str] = None):
    q = {}
    if category:
        q["category"] = category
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
    # Seed demo products
    if await db.products.count_documents({}) == 0:
        await db.products.insert_many(SEED_PRODUCTS)


SEED_PRODUCTS = [
    {"name": "Chemise Oxford Bleue", "description": "Chemise homme en coton Oxford, coupe régulière, idéale au bureau comme en week-end.", "price": 59.90, "category": "hommes", "image_url": "https://images.unsplash.com/photo-1525451350286-a21d5aef139c?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85", "images": [], "sizes": ["S", "M", "L", "XL"], "colors": ["Bleu", "Blanc"], "stock": 25, "featured": True, "created_at": now_iso()},
    {"name": "Veste en Jean Homme", "description": "Veste en denim intemporelle, parfaite pour la mi-saison.", "price": 89.00, "category": "hommes", "image_url": "https://images.unsplash.com/photo-1620834767726-61b1986287ff?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85", "images": [], "sizes": ["M", "L", "XL"], "colors": ["Bleu"], "stock": 15, "featured": False, "created_at": now_iso()},
    {"name": "Robe d'Été Fleurie", "description": "Robe légère femme, imprimé fleuri, coupe fluide pour l'été.", "price": 74.50, "category": "femmes", "image_url": "https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85", "images": [], "sizes": ["XS", "S", "M", "L"], "colors": ["Multicolore"], "stock": 20, "featured": True, "created_at": now_iso()},
    {"name": "Ensemble Élégant Femme", "description": "Ensemble tailleur moderne pour un look raffiné.", "price": 129.00, "category": "femmes", "image_url": "https://images.pexels.com/photos/29851410/pexels-photo-29851410.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "images": [], "sizes": ["S", "M", "L"], "colors": ["Beige"], "stock": 12, "featured": True, "created_at": now_iso()},
    {"name": "T-shirt Enfant Coloré", "description": "T-shirt en coton bio pour enfant, doux et résistant.", "price": 19.90, "category": "enfants", "image_url": "https://images.unsplash.com/photo-1557503800-1bdcd9acdc67?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85", "images": [], "sizes": ["2A", "4A", "6A", "8A"], "colors": ["Jaune", "Rouge"], "stock": 40, "featured": True, "created_at": now_iso()},
    {"name": "Tenue Enfant Confort", "description": "Ensemble confortable pour les journées de jeu.", "price": 34.90, "category": "enfants", "image_url": "https://images.unsplash.com/photo-1778824127232-a2f9c8ca41f7?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85", "images": [], "sizes": ["4A", "6A", "8A", "10A"], "colors": ["Vert"], "stock": 30, "featured": False, "created_at": now_iso()},
    {"name": "Sac à Main Cuir", "description": "Sac à main élégant en cuir véritable, finition premium.", "price": 149.00, "category": "accessoires", "image_url": "https://images.unsplash.com/photo-1610136649349-0f646f318053?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85", "images": [], "sizes": [], "colors": ["Marron", "Noir"], "stock": 10, "featured": True, "created_at": now_iso()},
    {"name": "Lunettes de Soleil", "description": "Lunettes de soleil tendance avec protection UV400.", "price": 45.00, "category": "accessoires", "image_url": "https://images.unsplash.com/photo-1577803645773-f96470509666?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85", "images": [], "sizes": [], "colors": ["Noir"], "stock": 50, "featured": False, "created_at": now_iso()},
]
