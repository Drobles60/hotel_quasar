from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user, require_role
from models import RateInput
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/rates", tags=["rates"])


@router.get("")
async def list_rates(user=Depends(get_current_user)):
    items = await db.rates.find({}, {"_id": 0}).to_list(100)
    type_ids = list(set(r["room_type_id"] for r in items))
    types = await db.room_types.find({"id": {"$in": type_ids}}, {"_id": 0}).to_list(100)
    type_map = {t["id"]: t["name"] for t in types}
    for item in items:
        item["room_type_name"] = type_map.get(item["room_type_id"], "Desconocido")
    return items


@router.post("")
async def create_rate(data: RateInput, user=Depends(require_role("admin"))):
    existing = await db.rates.find_one({"room_type_id": data.room_type_id})
    if existing:
        raise HTTPException(400, "Ya existe una tarifa para este tipo de habitación. Edítela en su lugar.")
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.rates.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/{id}")
async def update_rate(id: str, data: RateInput, user=Depends(require_role("admin"))):
    res = await db.rates.update_one({"id": id}, {"$set": data.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Tarifa no encontrada")
    updated = await db.rates.find_one({"id": id}, {"_id": 0})
    return updated


@router.delete("/{id}")
async def delete_rate(id: str, user=Depends(require_role("admin"))):
    result = await db.rates.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    return {"message": "Eliminado"}
