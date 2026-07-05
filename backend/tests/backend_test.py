"""Backend API tests for e-commerce boutique (Iteration 2: Stripe + Upload + Rebrand)."""
import os
import io
import time
import struct
import zlib
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@maboutique.com"
ADMIN_PASSWORD = "admin123"


def _make_png_bytes():
    """Generate a minimal 1x1 red PNG in-memory."""
    sig = b"\x89PNG\r\n\x1a\n"
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    ihdr = chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0))
    raw = b"\x00\xff\x00\x00"  # filter + RGB pixel
    idat = chunk(b"IDAT", zlib.compress(raw))
    iend = chunk(b"IEND", b"")
    return sig + ihdr + idat + iend


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    assert r.json()["role"] == "admin"
    return s


@pytest.fixture(scope="session")
def customer_session():
    s = requests.Session()
    email = f"test_customer_{int(time.time()*1000)}@example.com"
    r = s.post(f"{API}/auth/register", json={"name": "Test Customer", "email": email, "password": "password123"})
    assert r.status_code == 200, r.text
    s.email = email
    return s


@pytest.fixture(scope="session")
def seeded_product(admin_session):
    """Create a product used by checkout tests; DB price differs from what buyer will send."""
    payload = {"name": "TEST_Checkout_Product", "description": "d", "price": 49.99,
               "category": "hommes", "image_url": "", "sizes": ["M"], "colors": [],
               "stock": 10, "featured": False}
    r = admin_session.post(f"{API}/products", json=payload)
    assert r.status_code == 200, r.text
    pid = r.json()["id"]
    yield {"id": pid, "price": 49.99, "name": "TEST_Checkout_Product"}
    admin_session.delete(f"{API}/products/{pid}")


# ---------- Auth ----------
class TestAuth:
    def test_login_admin_sets_cookie(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        assert r.json()["role"] == "admin"
        assert "access_token" in s.cookies.get_dict()

    def test_login_invalid_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_me_requires_auth(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_returns_admin_user(self, admin_session):
        r = admin_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL


# ---------- Products CRUD ----------
class TestProducts:
    def test_empty_catalog_initial(self):
        # After purge, before any product creation
        r = requests.get(f"{API}/products")
        assert r.status_code == 200
        assert isinstance(r.json(), list)  # may be empty or contain TEST_ items from concurrent tests

    def test_create_requires_admin(self):
        r = requests.post(f"{API}/products", json={"name": "X", "price": 1, "category": "hommes"})
        assert r.status_code == 401

    def test_create_forbidden_for_customer(self, customer_session):
        r = customer_session.post(f"{API}/products", json={"name": "X", "price": 1, "category": "hommes"})
        assert r.status_code == 403

    def test_product_crud_admin(self, admin_session):
        payload = {"name": "TEST_Product_CRUD", "description": "d", "price": 10.5,
                   "category": "hommes", "image_url": "http://img", "sizes": ["M"],
                   "colors": ["Bleu"], "stock": 5, "featured": True}
        r = admin_session.post(f"{API}/products", json=payload)
        assert r.status_code == 200
        pid = r.json()["id"]
        # GET
        g = requests.get(f"{API}/products/{pid}")
        assert g.status_code == 200 and g.json()["price"] == 10.5
        # UPDATE
        payload["price"] = 22.0
        u = admin_session.put(f"{API}/products/{pid}", json=payload)
        assert u.status_code == 200 and u.json()["price"] == 22.0
        # DELETE
        d = admin_session.delete(f"{API}/products/{pid}")
        assert d.status_code == 200
        assert requests.get(f"{API}/products/{pid}").status_code == 404


# ---------- Upload & Files ----------
class TestUpload:
    def test_upload_requires_auth(self):
        png = _make_png_bytes()
        r = requests.post(f"{API}/upload",
                          files={"file": ("t.png", io.BytesIO(png), "image/png")})
        assert r.status_code == 401

    def test_upload_forbidden_for_customer(self, customer_session):
        png = _make_png_bytes()
        r = customer_session.post(f"{API}/upload",
                                  files={"file": ("t.png", io.BytesIO(png), "image/png")})
        assert r.status_code == 403

    def test_upload_rejects_unsupported_file_type(self, admin_session):
        r = admin_session.post(f"{API}/upload",
                               files={"file": ("evil.exe", io.BytesIO(b"MZ..."), "application/octet-stream")})
        assert r.status_code == 400

    def test_upload_success_and_serve(self, admin_session):
        png = _make_png_bytes()
        r = admin_session.post(f"{API}/upload",
                               files={"file": ("test.png", io.BytesIO(png), "image/png")})
        assert r.status_code == 200, r.text
        data = r.json()
        assert "path" in data and "url" in data
        assert data["url"].startswith("/api/files/")
        # Serve should be public (no auth required)
        serve_url = f"{BASE_URL}{data['url']}"
        s = requests.get(serve_url)
        assert s.status_code == 200
        assert s.headers.get("content-type", "").startswith("image/")
        assert s.content == png or len(s.content) > 0


# ---------- Checkout / Stripe ----------
class TestCheckout:
    def test_checkout_requires_auth(self):
        r = requests.post(f"{API}/checkout/session",
                          json={"items": [], "shipping": {}, "origin_url": BASE_URL})
        assert r.status_code in (401, 422)

    def test_status_requires_auth(self):
        r = requests.get(f"{API}/checkout/status/cs_fake")
        assert r.status_code == 401

    def test_checkout_empty_cart_400(self, customer_session):
        r = customer_session.post(f"{API}/checkout/session",
            json={"items": [], "shipping": {"full_name": "a", "address": "b",
                  "city": "c", "zip_code": "d", "phone": "e"}, "origin_url": BASE_URL})
        assert r.status_code == 400

    def test_checkout_session_creates_order_and_returns_stripe_url(self, customer_session, seeded_product):
        # Send a MANIPULATED price (1.00) — server should ignore and use DB price
        body = {
            "items": [{"product_id": seeded_product["id"], "name": "x",
                       "price": 1.00, "qty": 2, "size": "M", "image_url": ""}],
            "shipping": {"full_name": "TEST Buyer", "address": "1 rue Test",
                         "city": "Paris", "zip_code": "75000", "phone": "0100000000"},
            "origin_url": BASE_URL,
        }
        r = customer_session.post(f"{API}/checkout/session", json=body)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "url" in d and "session_id" in d and "order_id" in d
        assert "checkout.stripe.com" in d["url"]
        # Verify order status
        orders = customer_session.get(f"{API}/orders").json()
        order = next((o for o in orders if o["id"] == d["order_id"]), None)
        assert order is not None
        assert order["status"] == "en_attente_paiement"
        # Server-side price recompute: total must be 2 * 49.99 = 99.98, NOT 2 * 1.00
        assert order["total"] == round(seeded_product["price"] * 2, 2)
        # store session_id for status test
        pytest.session_id = d["session_id"]

    def test_checkout_status_returns_unpaid_for_new_session(self, customer_session):
        sid = getattr(pytest, "session_id", None)
        if not sid:
            pytest.skip("no session_id from previous test")
        r = customer_session.get(f"{API}/checkout/status/{sid}")
        assert r.status_code == 200, r.text
        d = r.json()
        assert "payment_status" in d and "status" in d
        # New session shouldn't be 'paid'
        assert d["payment_status"] != "paid"


# ---------- Orders ----------
class TestOrders:
    def test_admin_endpoints_forbidden_for_customer(self, customer_session):
        r = customer_session.get(f"{API}/admin/stats")
        assert r.status_code == 403

    def test_admin_stats(self, admin_session):
        r = admin_session.get(f"{API}/admin/stats")
        assert r.status_code == 200
        for k in ("products", "orders", "customers", "revenue"):
            assert k in r.json()
