from fastapi import APIRouter, Depends, HTTPException, Request
from database import db
from auth import hash_password, verify_password, create_token, get_current_user, require_role
from models import LoginInput, RegisterInput
from audit_helper import log_session, log_audit
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login")
async def login(data: LoginInput, request: Request):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(401, "Credenciales inválidas")
    token = create_token({
        "id": user["id"], "email": user["email"],
        "role": user["role"], "name": user["name"]
    })
    ua = request.headers.get("user-agent", "")
    await log_session(user["id"], user["name"], ua)
    await log_audit(user["id"], user["name"], "login", "user", user["id"])
    return {
        "token": token,
        "user": {
            "id": user["id"], "email": user["email"],
            "name": user["name"], "role": user["role"]
        }
    }


@router.post("/register")
async def register(data: RegisterInput, user=Depends(require_role("admin"))):
    if await db.users.find_one({"email": data.email}):
        raise HTTPException(400, "El email ya está registrado")
    doc = {
        "id": str(uuid.uuid4()),
        "email": data.email,
        "password_hash": hash_password(data.password),
        "name": data.name,
        "role": data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(doc)
    token = create_token({
        "id": doc["id"], "email": doc["email"],
        "role": doc["role"], "name": doc["name"]
    })
    return {
        "token": token,
        "user": {
            "id": doc["id"], "email": doc["email"],
            "name": doc["name"], "role": doc["role"]
        }
    }


@router.get("/me")
async def me(user=Depends(get_current_user)):
    return user
