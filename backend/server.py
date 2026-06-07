from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
import secrets
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from bson import ObjectId
import uuid

# ------------------- DB -------------------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="AgendaPro API")
api = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
FREE_PLAN_CLIENT_LIMIT = 50


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


# ------------------- Auth utils -------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": now_utc() + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 3600,
        path="/",
    )


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        user["id"] = str(user["_id"])
        del user["_id"]
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")


# ------------------- Models -------------------
class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    phone: str
    password: str


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    new_password: str


class ClientIn(BaseModel):
    name: str
    phone: str = ""
    whatsapp: str = ""
    birth_date: Optional[str] = None  # YYYY-MM-DD
    notes: str = ""


class ServiceIn(BaseModel):
    name: str
    duration_minutes: int = 30
    price: float = 0.0
    category: str = ""
    description: str = ""
    photo_url: str = ""
    active: bool = True


class AppointmentIn(BaseModel):
    client_id: str
    service_id: str
    start_time: str  # ISO
    end_time: str  # ISO
    status: Literal["agendado", "confirmado", "concluido", "cancelado"] = "agendado"
    notes: str = ""
    price: Optional[float] = None


class BusinessProfileIn(BaseModel):
    business_name: str = ""
    address: str = ""
    phone: str = ""
    logo_url: str = ""
    opening_hours: str = ""
    slug: str = ""
    welcome_message: str = ""


def slugify(text: str) -> str:
    import re
    import unicodedata
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-zA-Z0-9\s-]", "", text).strip().lower()
    text = re.sub(r"[\s_]+", "-", text)
    text = re.sub(r"-+", "-", text).strip("-")
    return text or "negocio"


class UpgradeIn(BaseModel):
    plan: Literal["free", "premium"]


# ------------------- Helpers -------------------
def doc_to_dict(doc):
    if not doc:
        return doc
    doc["id"] = str(doc.pop("_id"))
    return doc


# ------------------- Auth endpoints -------------------
@api.post("/auth/register")
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="E-mail já cadastrado")
    doc = {
        "name": payload.name,
        "email": email,
        "phone": payload.phone,
        "password_hash": hash_password(payload.password),
        "plan": "free",
        "created_at": iso(now_utc()),
    }
    res = await db.users.insert_one(doc)
    uid = str(res.inserted_id)
    # create empty business profile
    base_slug = await _ensure_unique_slug(slugify(payload.name), uid)
    await db.business_profiles.insert_one({
        "user_id": uid,
        "business_name": payload.name,
        "address": "",
        "phone": payload.phone,
        "logo_url": "",
        "opening_hours": "",
        "slug": base_slug,
        "welcome_message": "",
    })
    token = create_access_token(uid, email)
    set_auth_cookie(response, token)
    return {"id": uid, "name": payload.name, "email": email, "phone": payload.phone, "plan": "free", "token": token}


@api.post("/auth/login")
async def login(payload: LoginIn, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="E-mail ou senha incorretos")
    uid = str(user["_id"])
    token = create_access_token(uid, email)
    set_auth_cookie(response, token)
    return {
        "id": uid,
        "name": user["name"],
        "email": user["email"],
        "phone": user.get("phone", ""),
        "plan": user.get("plan", "free"),
        "token": token,
    }


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "phone": user.get("phone", ""),
        "plan": user.get("plan", "free"),
    }


@api.post("/auth/forgot-password")
async def forgot_password(payload: ForgotPasswordIn):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    # Always return ok to avoid email enumeration
    if user:
        token = secrets.token_urlsafe(32)
        expires = now_utc() + timedelta(hours=1)
        await db.password_reset_tokens.insert_one({
            "token": token,
            "user_id": str(user["_id"]),
            "expires_at": expires,
            "used": False,
        })
        logger.info(f"[PASSWORD RESET] Link para {email}: token={token}")
        return {"ok": True, "reset_token": token}
    return {"ok": True}


@api.post("/auth/reset-password")
async def reset_password(payload: ResetPasswordIn):
    rec = await db.password_reset_tokens.find_one({"token": payload.token})
    if not rec or rec.get("used"):
        raise HTTPException(status_code=400, detail="Token inválido ou já utilizado")
    if rec["expires_at"].replace(tzinfo=timezone.utc) < now_utc():
        raise HTTPException(status_code=400, detail="Token expirado")
    await db.users.update_one(
        {"_id": ObjectId(rec["user_id"])},
        {"$set": {"password_hash": hash_password(payload.new_password)}},
    )
    await db.password_reset_tokens.update_one({"_id": rec["_id"]}, {"$set": {"used": True}})
    return {"ok": True}


@api.post("/auth/upgrade-plan")
async def upgrade_plan(payload: UpgradeIn, user=Depends(get_current_user)):
    await db.users.update_one({"_id": ObjectId(user["id"])}, {"$set": {"plan": payload.plan}})
    return {"ok": True, "plan": payload.plan}


# ------------------- Clients -------------------
@api.get("/clients")
async def list_clients(user=Depends(get_current_user), search: str = ""):
    q = {"user_id": user["id"]}
    if search:
        q["name"] = {"$regex": search, "$options": "i"}
    items = await db.clients.find(q).sort("name", 1).to_list(1000)
    return [doc_to_dict(c) for c in items]


@api.post("/clients")
async def create_client(payload: ClientIn, user=Depends(get_current_user)):
    if user.get("plan", "free") == "free":
        count = await db.clients.count_documents({"user_id": user["id"]})
        if count >= FREE_PLAN_CLIENT_LIMIT:
            raise HTTPException(
                status_code=403,
                detail=f"Plano gratuito limitado a {FREE_PLAN_CLIENT_LIMIT} clientes. Faça upgrade para Premium.",
            )
    doc = payload.model_dump()
    doc["user_id"] = user["id"]
    doc["created_at"] = iso(now_utc())
    res = await db.clients.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return doc


@api.get("/clients/{client_id}")
async def get_client(client_id: str, user=Depends(get_current_user)):
    c = await db.clients.find_one({"_id": ObjectId(client_id), "user_id": user["id"]})
    if not c:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return doc_to_dict(c)


@api.put("/clients/{client_id}")
async def update_client(client_id: str, payload: ClientIn, user=Depends(get_current_user)):
    res = await db.clients.update_one(
        {"_id": ObjectId(client_id), "user_id": user["id"]},
        {"$set": payload.model_dump()},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return {"ok": True}


@api.delete("/clients/{client_id}")
async def delete_client(client_id: str, user=Depends(get_current_user)):
    await db.clients.delete_one({"_id": ObjectId(client_id), "user_id": user["id"]})
    return {"ok": True}


@api.get("/clients/{client_id}/history")
async def client_history(client_id: str, user=Depends(get_current_user)):
    appts = await db.appointments.find({
        "user_id": user["id"],
        "client_id": client_id,
    }).sort("start_time", -1).to_list(500)
    return [doc_to_dict(a) for a in appts]


# ------------------- Services -------------------
@api.get("/services")
async def list_services(user=Depends(get_current_user)):
    items = await db.services.find({"user_id": user["id"]}).sort("name", 1).to_list(1000)
    return [doc_to_dict(s) for s in items]


@api.post("/services")
async def create_service(payload: ServiceIn, user=Depends(get_current_user)):
    doc = payload.model_dump()
    doc["user_id"] = user["id"]
    doc["created_at"] = iso(now_utc())
    res = await db.services.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return doc


@api.put("/services/{service_id}")
async def update_service(service_id: str, payload: ServiceIn, user=Depends(get_current_user)):
    res = await db.services.update_one(
        {"_id": ObjectId(service_id), "user_id": user["id"]},
        {"$set": payload.model_dump()},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Serviço não encontrado")
    return {"ok": True}


@api.delete("/services/{service_id}")
async def delete_service(service_id: str, user=Depends(get_current_user)):
    await db.services.delete_one({"_id": ObjectId(service_id), "user_id": user["id"]})
    return {"ok": True}


# ------------------- Appointments -------------------
async def _enrich_appointment(a: dict):
    a = doc_to_dict(a)
    if a.get("client_id"):
        c = await db.clients.find_one({"_id": ObjectId(a["client_id"])})
        a["client_name"] = c["name"] if c else "—"
        a["client_phone"] = c.get("phone", "") if c else ""
        a["client_whatsapp"] = c.get("whatsapp", "") if c else ""
    if a.get("service_id"):
        s = await db.services.find_one({"_id": ObjectId(a["service_id"])})
        a["service_name"] = s["name"] if s else "—"
        if a.get("price") is None and s:
            a["price"] = s.get("price", 0)
    return a


@api.get("/appointments")
async def list_appointments(
    user=Depends(get_current_user),
    start: Optional[str] = None,
    end: Optional[str] = None,
    search: Optional[str] = None,
):
    q = {"user_id": user["id"]}
    if start and end:
        q["start_time"] = {"$gte": start, "$lte": end}
    items = await db.appointments.find(q).sort("start_time", 1).to_list(2000)
    enriched = [await _enrich_appointment(a) for a in items]
    if search:
        s = search.lower()
        enriched = [a for a in enriched if s in (a.get("client_name", "").lower())]
    return enriched


@api.post("/appointments")
async def create_appointment(payload: AppointmentIn, user=Depends(get_current_user)):
    # conflict check
    conflict = await db.appointments.find_one({
        "user_id": user["id"],
        "status": {"$ne": "cancelado"},
        "start_time": {"$lt": payload.end_time},
        "end_time": {"$gt": payload.start_time},
    })
    if conflict:
        raise HTTPException(status_code=409, detail="Horário em conflito com outro agendamento")
    doc = payload.model_dump()
    doc["user_id"] = user["id"]
    doc["created_at"] = iso(now_utc())
    # if price not set, fetch from service
    if doc.get("price") is None:
        svc = await db.services.find_one({"_id": ObjectId(payload.service_id)})
        doc["price"] = svc.get("price", 0) if svc else 0
    res = await db.appointments.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return await _enrich_appointment({**doc, "_id": ObjectId(doc["id"])})


@api.put("/appointments/{appt_id}")
async def update_appointment(appt_id: str, payload: AppointmentIn, user=Depends(get_current_user)):
    update_doc = payload.model_dump()
    res = await db.appointments.update_one(
        {"_id": ObjectId(appt_id), "user_id": user["id"]},
        {"$set": update_doc},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
    a = await db.appointments.find_one({"_id": ObjectId(appt_id)})
    return await _enrich_appointment(a)


@api.patch("/appointments/{appt_id}/status")
async def patch_status(appt_id: str, body: dict, user=Depends(get_current_user)):
    status = body.get("status")
    if status not in ["agendado", "confirmado", "concluido", "cancelado"]:
        raise HTTPException(status_code=400, detail="Status inválido")
    await db.appointments.update_one(
        {"_id": ObjectId(appt_id), "user_id": user["id"]},
        {"$set": {"status": status}},
    )
    return {"ok": True}


@api.delete("/appointments/{appt_id}")
async def delete_appointment(appt_id: str, user=Depends(get_current_user)):
    await db.appointments.delete_one({"_id": ObjectId(appt_id), "user_id": user["id"]})
    return {"ok": True}


# ------------------- Dashboard -------------------
@api.get("/dashboard")
async def dashboard(user=Depends(get_current_user)):
    today = now_utc().date()
    start = datetime(today.year, today.month, today.day, tzinfo=timezone.utc).isoformat()
    end = (datetime(today.year, today.month, today.day, tzinfo=timezone.utc) + timedelta(days=1)).isoformat()

    total_clients = await db.clients.count_documents({"user_id": user["id"]})
    today_appts = await db.appointments.find({
        "user_id": user["id"],
        "start_time": {"$gte": start, "$lt": end},
    }).sort("start_time", 1).to_list(500)
    today_revenue = sum(a.get("price", 0) for a in today_appts if a.get("status") == "concluido")

    # next upcoming (future, not cancelled)
    upcoming = await db.appointments.find({
        "user_id": user["id"],
        "start_time": {"$gte": now_utc().isoformat()},
        "status": {"$ne": "cancelado"},
    }).sort("start_time", 1).to_list(5)
    upcoming_enriched = [await _enrich_appointment(a) for a in upcoming]
    today_appts_enriched = [await _enrich_appointment(a) for a in today_appts]

    return {
        "total_clients": total_clients,
        "today_appointments_count": len(today_appts),
        "today_revenue": today_revenue,
        "upcoming": upcoming_enriched,
        "today_appointments": today_appts_enriched,
    }


# ------------------- Financial -------------------
@api.get("/financial/summary")
async def financial_summary(user=Depends(get_current_user)):
    today = now_utc().date()
    start_day = datetime(today.year, today.month, today.day, tzinfo=timezone.utc)
    start_week = start_day - timedelta(days=start_day.weekday())
    start_month = datetime(today.year, today.month, 1, tzinfo=timezone.utc)

    async def sum_revenue(since_iso: str):
        items = await db.appointments.find({
            "user_id": user["id"],
            "status": "concluido",
            "start_time": {"$gte": since_iso},
        }).to_list(5000)
        return sum(a.get("price", 0) for a in items), len(items)

    daily_total, daily_count = await sum_revenue(start_day.isoformat())
    weekly_total, weekly_count = await sum_revenue(start_week.isoformat())
    monthly_total, monthly_count = await sum_revenue(start_month.isoformat())

    # last 7 days breakdown
    breakdown = []
    for i in range(6, -1, -1):
        d = start_day - timedelta(days=i)
        d_end = d + timedelta(days=1)
        items = await db.appointments.find({
            "user_id": user["id"],
            "status": "concluido",
            "start_time": {"$gte": d.isoformat(), "$lt": d_end.isoformat()},
        }).to_list(5000)
        breakdown.append({
            "date": d.date().isoformat(),
            "total": sum(a.get("price", 0) for a in items),
        })

    return {
        "daily": {"total": daily_total, "count": daily_count},
        "weekly": {"total": weekly_total, "count": weekly_count},
        "monthly": {"total": monthly_total, "count": monthly_count},
        "last_7_days": breakdown,
    }


@api.get("/financial/history")
async def financial_history(user=Depends(get_current_user)):
    items = await db.appointments.find({
        "user_id": user["id"],
        "status": "concluido",
    }).sort("start_time", -1).to_list(1000)
    return [await _enrich_appointment(a) for a in items]


# ------------------- Business profile -------------------
async def _ensure_unique_slug(base: str, user_id: str) -> str:
    candidate = base
    i = 1
    while True:
        existing = await db.business_profiles.find_one({"slug": candidate})
        if not existing or existing.get("user_id") == user_id:
            return candidate
        i += 1
        candidate = f"{base}-{i}"


@api.get("/business")
async def get_business(user=Depends(get_current_user)):
    bp = await db.business_profiles.find_one({"user_id": user["id"]})
    if not bp:
        base_slug = await _ensure_unique_slug(slugify(user["name"]), user["id"])
        bp = {
            "user_id": user["id"],
            "business_name": user["name"],
            "address": "",
            "phone": user.get("phone", ""),
            "logo_url": "",
            "opening_hours": "",
            "slug": base_slug,
            "welcome_message": "",
        }
        await db.business_profiles.insert_one(bp)
    elif not bp.get("slug"):
        base_slug = await _ensure_unique_slug(slugify(bp.get("business_name") or user["name"]), user["id"])
        await db.business_profiles.update_one({"_id": bp["_id"]}, {"$set": {"slug": base_slug}})
        bp["slug"] = base_slug
    return doc_to_dict(bp)


@api.put("/business")
async def update_business(payload: BusinessProfileIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    # slug handling
    raw_slug = (data.get("slug") or "").strip()
    base = slugify(raw_slug or data.get("business_name", "") or user["name"])
    data["slug"] = await _ensure_unique_slug(base, user["id"])
    await db.business_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": data},
        upsert=True,
    )
    return {"ok": True, "slug": data["slug"]}


# ------------------- PUBLIC (no auth) booking -------------------
class PublicBookIn(BaseModel):
    client_name: str
    client_whatsapp: str
    service_id: str
    start_time: str  # ISO


@api.get("/public/{slug}")
async def public_business(slug: str):
    bp = await db.business_profiles.find_one({"slug": slug})
    if not bp:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    user_id = bp["user_id"]
    services_cursor = db.services.find({"user_id": user_id, "active": {"$ne": False}}).sort("name", 1)
    services = [doc_to_dict(s) for s in await services_cursor.to_list(500)]
    return {
        "business_name": bp.get("business_name", ""),
        "address": bp.get("address", ""),
        "phone": bp.get("phone", ""),
        "logo_url": bp.get("logo_url", ""),
        "opening_hours": bp.get("opening_hours", ""),
        "welcome_message": bp.get("welcome_message", ""),
        "slug": bp.get("slug", ""),
        "services": services,
    }


@api.get("/public/{slug}/slots")
async def public_slots(slug: str, service_id: str, date: str):
    """Return available 30-min slots between 08:00 and 20:00 for the given date."""
    bp = await db.business_profiles.find_one({"slug": slug})
    if not bp:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    user_id = bp["user_id"]
    svc = await db.services.find_one({"_id": ObjectId(service_id), "user_id": user_id})
    if not svc:
        raise HTTPException(status_code=404, detail="Serviço não encontrado")
    duration = int(svc.get("duration_minutes", 30))

    # date is YYYY-MM-DD; produce slots in UTC
    y, m, d = [int(x) for x in date.split("-")]
    day_start = datetime(y, m, d, 8, 0, tzinfo=timezone.utc)
    day_end = datetime(y, m, d, 20, 0, tzinfo=timezone.utc)

    existing = await db.appointments.find({
        "user_id": user_id,
        "status": {"$ne": "cancelado"},
        "start_time": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()},
    }).to_list(500)
    busy = []
    for a in existing:
        try:
            s = datetime.fromisoformat(a["start_time"])
            e = datetime.fromisoformat(a["end_time"])
            busy.append((s, e))
        except Exception:
            pass

    slots = []
    cur = day_start
    step = timedelta(minutes=30)
    dur = timedelta(minutes=duration)
    now = now_utc()
    while cur + dur <= day_end:
        end = cur + dur
        # exclude past slots
        available = cur >= now
        if available:
            for (bs, be) in busy:
                if cur < be and end > bs:
                    available = False
                    break
        slots.append({"start": cur.isoformat(), "end": end.isoformat(), "available": available})
        cur += step
    return {"date": date, "duration_minutes": duration, "slots": slots}


@api.post("/public/{slug}/book")
async def public_book(slug: str, payload: PublicBookIn):
    bp = await db.business_profiles.find_one({"slug": slug})
    if not bp:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    user_id = bp["user_id"]
    svc = await db.services.find_one({"_id": ObjectId(payload.service_id), "user_id": user_id})
    if not svc or svc.get("active") is False:
        raise HTTPException(status_code=404, detail="Serviço não disponível")

    start_dt = datetime.fromisoformat(payload.start_time.replace("Z", "+00:00"))
    if start_dt.tzinfo is None:
        start_dt = start_dt.replace(tzinfo=timezone.utc)
    end_dt = start_dt + timedelta(minutes=int(svc.get("duration_minutes", 30)))

    # Check business plan client limit
    owner = await db.users.find_one({"_id": ObjectId(user_id)})
    plan = (owner or {}).get("plan", "free")

    # conflict check
    conflict = await db.appointments.find_one({
        "user_id": user_id,
        "status": {"$ne": "cancelado"},
        "start_time": {"$lt": end_dt.isoformat()},
        "end_time": {"$gt": start_dt.isoformat()},
    })
    if conflict:
        raise HTTPException(status_code=409, detail="Horário não disponível")

    # find or create client (by whatsapp)
    wa_clean = "".join(ch for ch in payload.client_whatsapp if ch.isdigit())
    client = None
    if wa_clean:
        client = await db.clients.find_one({"user_id": user_id, "$or": [{"whatsapp": wa_clean}, {"phone": wa_clean}]})
    if not client:
        if plan == "free":
            count = await db.clients.count_documents({"user_id": user_id})
            if count >= FREE_PLAN_CLIENT_LIMIT:
                raise HTTPException(status_code=403, detail="Esta empresa atingiu o limite de clientes do plano gratuito.")
        new_client = {
            "user_id": user_id,
            "name": payload.client_name,
            "phone": wa_clean,
            "whatsapp": wa_clean,
            "birth_date": None,
            "notes": "Cliente cadastrado via página pública",
            "created_at": iso(now_utc()),
        }
        res = await db.clients.insert_one(new_client)
        client_id = str(res.inserted_id)
    else:
        client_id = str(client["_id"])

    appt = {
        "user_id": user_id,
        "client_id": client_id,
        "service_id": payload.service_id,
        "start_time": start_dt.isoformat(),
        "end_time": end_dt.isoformat(),
        "status": "agendado",
        "notes": f"Agendado online por {payload.client_name}",
        "price": svc.get("price", 0),
        "created_at": iso(now_utc()),
        "source": "public",
    }
    res = await db.appointments.insert_one(appt)
    return {
        "ok": True,
        "appointment_id": str(res.inserted_id),
        "start_time": appt["start_time"],
        "service_name": svc.get("name"),
        "business_name": bp.get("business_name"),
        "business_phone": bp.get("phone", ""),
    }


# ------------------- Startup -------------------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.clients.create_index("user_id")
    await db.services.create_index("user_id")
    await db.appointments.create_index([("user_id", 1), ("start_time", 1)])
    await db.business_profiles.create_index("slug", unique=True, sparse=True)
    await db.business_profiles.create_index("user_id", unique=True)

    # seed admin if not present
    admin_email = os.environ.get("ADMIN_EMAIL")
    admin_pwd = os.environ.get("ADMIN_PASSWORD")
    if admin_email and admin_pwd:
        existing = await db.users.find_one({"email": admin_email.lower()})
        if not existing:
            doc = {
                "name": "Admin",
                "email": admin_email.lower(),
                "phone": "",
                "password_hash": hash_password(admin_pwd),
                "plan": "premium",
                "created_at": iso(now_utc()),
            }
            res = await db.users.insert_one(doc)
            uid = str(res.inserted_id)
            base_slug = await _ensure_unique_slug(slugify("Admin"), uid)
            await db.business_profiles.insert_one({
                "user_id": uid,
                "business_name": "AgendaPro Admin",
                "address": "",
                "phone": "",
                "logo_url": "",
                "opening_hours": "",
                "slug": base_slug,
                "welcome_message": "",
            })
            logger.info(f"Admin seed criado: {admin_email}")
    logger.info("AgendaPro API started")


@app.on_event("shutdown")
async def shutdown():
    client.close()
