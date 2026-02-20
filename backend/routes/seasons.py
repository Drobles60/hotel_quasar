from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user, require_role
from models import SeasonInput
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/seasons", tags=["seasons"])


@router.get("")
async def list_seasons(user=Depends(get_current_user)):
    items = await db.seasons.find({}, {"_id": 0}).to_list(100)
    return items


@router.post("")
async def create_season(data: SeasonInput, user=Depends(require_role("admin"))):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.seasons.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/{id}")
async def update_season(id: str, data: SeasonInput, user=Depends(require_role("admin"))):
    res = await db.seasons.update_one({"id": id}, {"$set": data.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Temporada no encontrada")
    updated = await db.seasons.find_one({"id": id}, {"_id": 0})
    return updated


@router.delete("/{id}")
async def delete_season(id: str, user=Depends(require_role("admin"))):
    result = await db.seasons.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    return {"message": "Eliminado"}
