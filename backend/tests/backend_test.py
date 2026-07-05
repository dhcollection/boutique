"""Backend API tests for e-commerce boutique."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://apparel-central-58.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@maboutique.com"
ADMIN_PASSWORD = "admin123"


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["role"] == "admin"
    return s


@pytest.fixture(scope="session")
def customer_session():
    s = requests.Session()
    email = f"test_customer_{int(time.time())}@example.com"
    r = s.post(f"{API}/auth/register", json={"name": "Test Customer", "email": email, "password": "password123"})
    assert r.status_code == 200, f"register failed: {r.text}"
    s.email = email
    return s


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

    def test_me_returns_user(self, admin_session):
        r = admin_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_register_new_customer(self):
        s = requests.Session()
        email = f"reg_{int(time.time()*1000)}@example.com"
        r = s.post(f"{API}/auth/register", json={"name": "Reg", "email": email, "password": "password123"})
        assert r.status_code == 200
        assert r.json()["role"] == "customer"
        # duplicate
        r2 = s.post(f"{API}/auth/register", json={"name": "Reg", "email": email, "password": "password123"})
        assert r2.status_code == 400


# ---------- Products ----------
class TestProducts:
    def test_list_products(self):
        r = requests.get(f"{API}/products")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        assert "id" in data[0] and "_id" not in data[0]

    def test_filter_by_category(self):
        r = requests.get(f"{API}/products", params={"category": "femmes"})
        assert r.status_code == 200
        for p in r.json():
            assert p["category"] == "femmes"

    def test_search_products(self):
        r = requests.get(f"{API}/products", params={"search": "Chemise"})
        assert r.status_code == 200
        assert any("Chemise" in p["name"] for p in r.json())

    def test_get_product_detail(self):
        products = requests.get(f"{API}/products").json()
        pid = products[0]["id"]
        r = requests.get(f"{API}/products/{pid}")
        assert r.status_code == 200
        assert r.json()["id"] == pid

    def test_create_requires_admin(self):
        r = requests.post(f"{API}/products", json={"name": "X", "price": 1, "category": "hommes"})
        assert r.status_code == 401

    def test_product_crud_admin(self, admin_session):
        payload = {"name": "TEST_Product", "description": "d", "price": 10.5,
                   "category": "hommes", "image_url": "http://img", "sizes": ["M"],
                   "colors": ["Bleu"], "stock": 5, "featured": True}
        r = admin_session.post(f"{API}/products", json=payload)
        assert r.status_code == 200
        pid = r.json()["id"]
        assert r.json()["name"] == "TEST_Product"

        # GET verify persistence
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


# ---------- Orders ----------
class TestOrders:
    def test_create_order_requires_auth(self):
        r = requests.post(f"{API}/orders", json={"items": [], "shipping": {}})
        assert r.status_code in (401, 422)

    def test_order_flow(self, customer_session, admin_session):
        products = requests.get(f"{API}/products").json()
        p = products[0]
        order = {
            "items": [{"product_id": p["id"], "name": p["name"], "price": p["price"],
                       "qty": 2, "size": "M", "image_url": p.get("image_url", "")}],
            "shipping": {"full_name": "TEST User", "address": "1 rue Test",
                         "city": "Paris", "zip_code": "75000", "phone": "0100000000"}
        }
        r = customer_session.post(f"{API}/orders", json=order)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "en_attente"
        assert data["total"] == round(p["price"] * 2, 2)
        oid = data["id"]

        # my orders
        m = customer_session.get(f"{API}/orders")
        assert m.status_code == 200
        assert any(o["id"] == oid for o in m.json())

        # admin sees it and can update status
        a = admin_session.get(f"{API}/admin/orders")
        assert a.status_code == 200
        assert any(o["id"] == oid for o in a.json())

        u = admin_session.put(f"{API}/admin/orders/{oid}", json={"status": "expediee"})
        assert u.status_code == 200 and u.json()["status"] == "expediee"

    def test_admin_stats(self, admin_session):
        r = admin_session.get(f"{API}/admin/stats")
        assert r.status_code == 200
        for k in ("products", "orders", "customers", "revenue"):
            assert k in r.json()

    def test_admin_endpoints_forbidden_for_customer(self, customer_session):
        r = customer_session.get(f"{API}/admin/stats")
        assert r.status_code == 403
