"""AgendaPro iteration 2 backend tests — multi-segment (barbearia + lanchonete).
Covers:
  * register with business_type=lanchonete (trial 7 days)
  * register with business_type=barbearia
  * login/me return business_type + free_trial_ends_at
  * barbearia free plan blocks 16th client (limit=15)
  * lanchonete CRUD: categories, products, coupons
  * lanchonete endpoints return 403 for barbearia users
  * public store /api/public/loja/{slug}: listing, ordering, coupon (percent/fixed/min_order),
    order status retrieval
  * /api/orders kanban listing, PATCH /api/orders/{oid}/status
  * /api/store/dashboard aggregation
  * Multi-tenant isolation (two lanchonete users don't see each other's data)
  * Trial expired => 402 on protected endpoints + public store 402
"""
import os
import uuid
import requests
import pytest
from datetime import datetime, timezone, timedelta
from pymongo import MongoClient
from bson import ObjectId

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME")


def _c(token=None):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    if token:
        s.headers.update({"Authorization": f"Bearer {token}"})
    return s


def _register(business_type="barbearia", name_prefix="TEST"):
    email = f"test_{business_type}_{uuid.uuid4().hex[:8]}@agendapro.com"
    r = requests.post(f"{API}/auth/register", json={
        "name": f"{name_prefix} {business_type} {uuid.uuid4().hex[:4]}",
        "email": email,
        "phone": "11999990000",
        "password": "senha123",
        "business_type": business_type,
    })
    assert r.status_code == 200, r.text
    d = r.json()
    d["email"] = email
    return d


# ---------- shared fixtures ----------
@pytest.fixture(scope="module")
def barber():
    return _register("barbearia")


@pytest.fixture(scope="module")
def store_a():
    return _register("lanchonete")


@pytest.fixture(scope="module")
def store_b():
    return _register("lanchonete")


# ============ Registration / Auth ============
class TestRegisterMultiSegment:
    def test_register_lanchonete_sets_trial(self, store_a):
        assert store_a["business_type"] == "lanchonete"
        assert store_a["plan"] == "free"
        assert store_a.get("free_trial_ends_at"), "free_trial_ends_at must be set"
        # ~7 days in the future (use total_seconds for precision instead of integer days)
        end = datetime.fromisoformat(store_a["free_trial_ends_at"])
        delta = end - datetime.now(timezone.utc)
        seconds = delta.total_seconds()
        assert 6 * 86400 < seconds <= 7 * 86400 + 60, f"trial should be ~7 days, got {delta}"

    def test_register_barbearia_no_trial(self, barber):
        assert barber["business_type"] == "barbearia"
        assert barber["plan"] == "free"
        assert not barber.get("free_trial_ends_at"), "barbearia should not have trial"

    def test_login_returns_business_type(self, store_a):
        r = requests.post(f"{API}/auth/login", json={"email": store_a["email"], "password": "senha123"})
        assert r.status_code == 200
        d = r.json()
        assert d["business_type"] == "lanchonete"
        assert d.get("free_trial_ends_at")

    def test_me_returns_business_type(self, store_a):
        r = _c(store_a["token"]).get(f"{API}/auth/me")
        assert r.status_code == 200
        d = r.json()
        assert d["business_type"] == "lanchonete"
        assert d.get("free_trial_ends_at")


# ============ Free plan limit barbearia = 15 ============
class TestBarberClientLimit:
    def test_block_at_16th_client(self, barber):
        c = _c(barber["token"])
        created = []
        for i in range(15):
            r = c.post(f"{API}/clients", json={"name": f"TEST_lim_{i}", "phone": "", "whatsapp": "", "notes": ""})
            assert r.status_code == 200, f"create #{i+1} failed: {r.status_code} {r.text}"
            created.append(r.json()["id"])
        # 16th -> 403
        r16 = c.post(f"{API}/clients", json={"name": "TEST_lim_16", "phone": "", "whatsapp": "", "notes": ""})
        assert r16.status_code == 403, f"expected 403, got {r16.status_code}: {r16.text}"
        assert "15" in r16.json().get("detail", "")
        # cleanup
        for cid in created:
            c.delete(f"{API}/clients/{cid}")


# ============ Lanchonete CRUD ============
class TestLanchoneteCategories:
    def test_crud(self, store_a):
        c = _c(store_a["token"])
        r = c.post(f"{API}/menu/categories", json={"name": "TEST_Lanches", "sort_order": 1, "active": True})
        assert r.status_code == 200, r.text
        cid = r.json()["id"]
        rl = c.get(f"{API}/menu/categories")
        assert any(x["id"] == cid for x in rl.json())
        ru = c.put(f"{API}/menu/categories/{cid}", json={"name": "TEST_Lanches Edit", "sort_order": 2, "active": False})
        assert ru.status_code == 200
        rl2 = c.get(f"{API}/menu/categories")
        item = next(x for x in rl2.json() if x["id"] == cid)
        assert item["name"] == "TEST_Lanches Edit"
        assert item["active"] is False
        rd = c.delete(f"{API}/menu/categories/{cid}")
        assert rd.status_code == 200


class TestLanchoneteProducts:
    def test_crud_with_all_fields(self, store_a):
        c = _c(store_a["token"])
        # category first
        rc = c.post(f"{API}/menu/categories", json={"name": "TEST_cat_p", "sort_order": 0, "active": True})
        cat_id = rc.json()["id"]
        r = c.post(f"{API}/menu/products", json={
            "name": "TEST_Hamburguer", "description": "Pão+carne",
            "price": 25.5, "category_id": cat_id,
            "photo_url": "http://img/x.jpg", "is_combo": False,
            "featured": True, "active": True,
        })
        assert r.status_code == 200, r.text
        pid = r.json()["id"]
        # all fields persisted
        rl = c.get(f"{API}/menu/products")
        p = next(x for x in rl.json() if x["id"] == pid)
        assert p["description"] == "Pão+carne"
        assert p["photo_url"] == "http://img/x.jpg"
        assert p["featured"] is True
        assert p["category_id"] == cat_id
        # update
        ru = c.put(f"{API}/menu/products/{pid}", json={
            "name": "TEST_Hamburguer Edit", "description": "novo",
            "price": 30, "category_id": cat_id, "photo_url": "",
            "is_combo": True, "featured": False, "active": True,
        })
        assert ru.status_code == 200
        # cleanup
        c.delete(f"{API}/menu/products/{pid}")
        c.delete(f"{API}/menu/categories/{cat_id}")


class TestLanchoneteCoupons:
    def test_crud_uppercase_code(self, store_a):
        c = _c(store_a["token"])
        r = c.post(f"{API}/coupons", json={
            "code": "test10", "description": "10%",
            "discount_type": "percent", "discount_value": 10,
            "min_order": 30, "active": True,
        })
        assert r.status_code == 200, r.text
        cid = r.json()["id"]
        assert r.json()["code"] == "TEST10", "code must be uppercased"
        # list
        rl = c.get(f"{API}/coupons")
        assert any(x["code"] == "TEST10" for x in rl.json())
        # update
        ru = c.put(f"{API}/coupons/{cid}", json={
            "code": "fix5", "description": "",
            "discount_type": "fixed", "discount_value": 5,
            "min_order": 0, "active": True,
        })
        assert ru.status_code == 200
        rl2 = c.get(f"{API}/coupons")
        item = next(x for x in rl2.json() if x["id"] == cid)
        assert item["code"] == "FIX5"
        assert item["discount_type"] == "fixed"
        c.delete(f"{API}/coupons/{cid}")


# ============ Access control: barbearia cannot use lanchonete endpoints ============
class TestSegmentAccessControl:
    @pytest.mark.parametrize("path", [
        "/menu/categories", "/menu/products", "/coupons",
        "/orders", "/store/dashboard",
    ])
    def test_barbearia_blocked_403(self, barber, path):
        r = _c(barber["token"]).get(f"{API}{path}")
        assert r.status_code == 403, f"{path} -> {r.status_code} {r.text}"
        assert "lanchonete" in r.json().get("detail", "").lower() or "restrito" in r.json().get("detail", "").lower()


# ============ Public store + order flow ============
@pytest.fixture(scope="module")
def store_a_setup(store_a):
    """Configure store_a with a slug + products + coupon. Returns shared state."""
    c = _c(store_a["token"])
    slug = f"test-loja-{uuid.uuid4().hex[:6]}"
    c.put(f"{API}/business", json={
        "business_name": "TEST Loja", "address": "Rua 1", "phone": "1199",
        "logo_url": "", "opening_hours": "8-22", "slug": slug,
        "welcome_message": "Bem-vindo", "delivery_fee": 5.0, "prep_time_minutes": 25,
    })
    # need to flag business_profile as lanchonete (register already did)
    cat = c.post(f"{API}/menu/categories", json={"name": "TEST_cat_pub", "sort_order": 0, "active": True}).json()
    prod1 = c.post(f"{API}/menu/products", json={
        "name": "TEST_X-Burger", "description": "", "price": 20.0,
        "category_id": cat["id"], "photo_url": "", "is_combo": False,
        "featured": False, "active": True,
    }).json()
    prod2 = c.post(f"{API}/menu/products", json={
        "name": "TEST_X-Combo", "description": "", "price": 30.0,
        "category_id": cat["id"], "photo_url": "", "is_combo": True,
        "featured": False, "active": True,
    }).json()
    coupon_pct = c.post(f"{API}/coupons", json={
        "code": "off10", "description": "",
        "discount_type": "percent", "discount_value": 10,
        "min_order": 0, "active": True,
    }).json()
    coupon_fix = c.post(f"{API}/coupons", json={
        "code": "menos5", "description": "",
        "discount_type": "fixed", "discount_value": 5,
        "min_order": 25, "active": True,
    }).json()
    return {"slug": slug, "p1": prod1["id"], "p2": prod2["id"],
            "cp_pct": coupon_pct["id"], "cp_fix": coupon_fix["id"], "cat": cat["id"],
            "owner_token": store_a["token"]}


class TestPublicStoreFlow:
    def test_public_listing(self, store_a_setup):
        r = requests.get(f"{API}/public/loja/{store_a_setup['slug']}")
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["business_name"] == "TEST Loja"
        assert d["delivery_fee"] == 5.0
        ids = [p["id"] for p in d["products"]]
        assert store_a_setup["p1"] in ids
        assert store_a_setup["p2"] in ids
        assert len(d["categories"]) >= 1

    def test_public_order_entrega_no_coupon(self, store_a_setup):
        r = requests.post(f"{API}/public/loja/{store_a_setup['slug']}/order", json={
            "customer_name": "Cliente Teste", "customer_phone": "11912345678",
            "delivery_type": "entrega", "address": "Rua Z, 1", "notes": "",
            "payment_method": "dinheiro",
            "items": [{"product_id": store_a_setup["p1"], "quantity": 2, "notes": "sem cebola"}],
            "coupon_code": "",
        })
        assert r.status_code == 200, r.text
        d = r.json()
        # 2 * 20 = 40 subtotal + 5 delivery = 45
        assert d["subtotal"] == 40.0
        assert d["delivery_fee"] == 5.0
        assert d["discount"] == 0.0
        assert d["total"] == 45.0
        assert d["status"] == "recebido"
        # status query as customer
        r2 = requests.get(f"{API}/public/loja/{store_a_setup['slug']}/order/{d['order_id']}")
        assert r2.status_code == 200
        assert r2.json()["status"] == "recebido"

    def test_public_order_retirada_no_delivery_fee(self, store_a_setup):
        r = requests.post(f"{API}/public/loja/{store_a_setup['slug']}/order", json={
            "customer_name": "C2", "customer_phone": "11912345678",
            "delivery_type": "retirada", "address": "", "notes": "",
            "payment_method": "pix",
            "items": [{"product_id": store_a_setup["p1"], "quantity": 1}],
            "coupon_code": "",
        })
        assert r.status_code == 200
        d = r.json()
        assert d["delivery_fee"] == 0.0
        assert d["total"] == 20.0

    def test_coupon_percent(self, store_a_setup):
        r = requests.post(f"{API}/public/loja/{store_a_setup['slug']}/order", json={
            "customer_name": "C3", "customer_phone": "11912345678",
            "delivery_type": "retirada", "address": "", "notes": "",
            "payment_method": "",
            "items": [{"product_id": store_a_setup["p1"], "quantity": 1}],
            "coupon_code": "off10",
        })
        assert r.status_code == 200, r.text
        d = r.json()
        # 20 - 10% = 18
        assert d["discount"] == 2.0
        assert d["total"] == 18.0

    def test_coupon_fixed_validates_min_order(self, store_a_setup):
        # subtotal 20 < min_order 25 -> 400
        r = requests.post(f"{API}/public/loja/{store_a_setup['slug']}/order", json={
            "customer_name": "C4", "customer_phone": "1",
            "delivery_type": "retirada", "address": "", "notes": "",
            "payment_method": "",
            "items": [{"product_id": store_a_setup["p1"], "quantity": 1}],
            "coupon_code": "menos5",
        })
        assert r.status_code == 400
        assert "mínimo" in r.json().get("detail", "").lower() or "minimo" in r.json().get("detail", "").lower()

    def test_coupon_fixed_applies(self, store_a_setup):
        # subtotal 30 (combo) >= 25 -> -5 discount
        r = requests.post(f"{API}/public/loja/{store_a_setup['slug']}/order", json={
            "customer_name": "C5", "customer_phone": "1",
            "delivery_type": "retirada", "address": "", "notes": "",
            "payment_method": "",
            "items": [{"product_id": store_a_setup["p2"], "quantity": 1}],
            "coupon_code": "menos5",
        })
        assert r.status_code == 200
        d = r.json()
        assert d["discount"] == 5.0
        assert d["total"] == 25.0

    def test_invalid_coupon_400(self, store_a_setup):
        r = requests.post(f"{API}/public/loja/{store_a_setup['slug']}/order", json={
            "customer_name": "C6", "customer_phone": "1",
            "delivery_type": "retirada", "address": "", "notes": "",
            "payment_method": "",
            "items": [{"product_id": store_a_setup["p1"], "quantity": 1}],
            "coupon_code": "NAOEXISTE",
        })
        assert r.status_code == 400

    def test_owner_sees_order_and_status_update(self, store_a_setup, store_a):
        # place an order
        r = requests.post(f"{API}/public/loja/{store_a_setup['slug']}/order", json={
            "customer_name": "C7", "customer_phone": "1",
            "delivery_type": "retirada", "address": "", "notes": "",
            "payment_method": "",
            "items": [{"product_id": store_a_setup["p1"], "quantity": 1}],
            "coupon_code": "",
        })
        oid = r.json()["order_id"]
        c = _c(store_a["token"])
        rl = c.get(f"{API}/orders")
        assert rl.status_code == 200
        assert any(o["id"] == oid for o in rl.json())
        # patch status through kanban
        for st in ["preparo", "saiu_entrega", "entregue"]:
            rp = c.patch(f"{API}/orders/{oid}/status", json={"status": st})
            assert rp.status_code == 200, rp.text
            assert rp.json()["status"] == st
        # invalid status
        rb = c.patch(f"{API}/orders/{oid}/status", json={"status": "invalido"})
        assert rb.status_code == 422  # pydantic literal rejection


class TestStoreDashboard:
    def test_dashboard_fields(self, store_a):
        r = _c(store_a["token"]).get(f"{API}/store/dashboard")
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ["today_count", "today_revenue", "pending_orders", "top_products"]:
            assert k in d
        assert isinstance(d["top_products"], list)


# ============ Multi-tenant isolation between lanchonete users ============
class TestLanchoneteMultiTenant:
    def test_b_does_not_see_a_products_and_orders(self, store_a, store_b, store_a_setup):
        cb = _c(store_b["token"])
        prods_b = cb.get(f"{API}/menu/products").json()
        assert not any(p["id"] == store_a_setup["p1"] for p in prods_b)
        orders_b = cb.get(f"{API}/orders").json()
        # store_b has no orders yet
        assert isinstance(orders_b, list)
        assert len(orders_b) == 0


# ============ Trial expiration ============
@pytest.mark.skipif(not MONGO_URL or not DB_NAME, reason="MONGO_URL/DB_NAME not set")
class TestTrialExpired:
    def test_expired_returns_402(self):
        # create a fresh lanchonete user then force expiration via Mongo
        u = _register("lanchonete", "TEST_EXP")
        mc = MongoClient(MONGO_URL)
        try:
            past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
            mc[DB_NAME].users.update_one(
                {"_id": ObjectId(u["id"])},
                {"$set": {"free_trial_ends_at": past}},
            )
        finally:
            mc.close()
        c = _c(u["token"])
        # protected lanchonete endpoint returns 402
        r = c.get(f"{API}/menu/products")
        assert r.status_code == 402, f"expected 402, got {r.status_code} {r.text}"
        assert "expirado" in r.json().get("detail", "").lower() or "premium" in r.json().get("detail", "").lower()
        # auth/me still works (no trial gate)
        rm = c.get(f"{API}/auth/me")
        assert rm.status_code == 200

    def test_upgrade_restores_access(self):
        u = _register("lanchonete", "TEST_UP")
        mc = MongoClient(MONGO_URL)
        try:
            past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
            mc[DB_NAME].users.update_one(
                {"_id": ObjectId(u["id"])},
                {"$set": {"free_trial_ends_at": past}},
            )
        finally:
            mc.close()
        c = _c(u["token"])
        assert c.get(f"{API}/menu/products").status_code == 402
        # upgrade
        ru = c.post(f"{API}/auth/upgrade-plan", json={"plan": "premium"})
        assert ru.status_code == 200
        # now should work
        r2 = c.get(f"{API}/menu/products")
        assert r2.status_code == 200
