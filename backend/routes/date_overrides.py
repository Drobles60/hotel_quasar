from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user, require_role
from models import DateOverrideInput
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/date-overrides", tags=["date-overrides"])


@router.get("")
async def list_overrides(user=Depends(get_current_user)):
    items = await db.date_overrides.find({}, {"_id": 0}).to_list(500)
    type_ids = list(set(o["room_type_id"] for o in items))
    types = await db.room_types.find({"id": {"$in": type_ids}}, {"_id": 0}).to_list(100)
    type_map = {t["id"]: t["name"] for t in types}
    for item in items:
        item["room_type_name"] = type_map.get(item["room_type_id"], "Desconocido")
    return items


@router.post("")
async def create_override(data: DateOverrideInput, user=Depends(require_role("admin"))):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.date_overrides.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/{id}")
async def update_override(id: str, data: DateOverrideInput, user=Depends(require_role("admin"))):
    res = await db.date_overrides.update_one({"id": id}, {"$set": data.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Override no encontrado")
    updated = await db.date_overrides.find_one({"id": id}, {"_id": 0})
    return updated


@router.delete("/{id}")
async def delete_override(id: str, user=Depends(require_role("admin"))):
    result = await db.date_overrides.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    return {"message": "Eliminado"}
