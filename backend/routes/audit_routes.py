from fastapi import APIRouter, Depends, Query
from database import db
from auth import require_role
from typing import Optional

router = APIRouter(prefix="/api/audit", tags=["audit"])


@router.get("")
async def list_audit_logs(
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    user=Depends(require_role("admin"))
):
    query = {}
    if entity_type:
        query["entity_type"] = entity_type
    if action:
        query["action"] = action

    total = await db.audit_logs.count_documents(query)
    skip = (page - 1) * limit
    items = await db.audit_logs.find(query, {"_id": 0}).sort(
        "created_at", -1
    ).skip(skip).limit(limit).to_list(limit)

    return {"items": items, "total": total, "page": page}


@router.get("/sessions")
async def list_sessions(
    page: int = 1,
    limit: int = 50,
    user=Depends(require_role("admin"))
):
    total = await db.user_sessions.count_documents({})
    skip = (page - 1) * limit
    items = await db.user_sessions.find({}, {"_id": 0}).sort(
        "login_at", -1
    ).skip(skip).limit(limit).to_list(limit)

    return {"items": items, "total": total, "page": page}
