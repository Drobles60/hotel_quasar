from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user, require_role
from models import AmenityInput
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/amenities", tags=["amenities"])


@router.get("")
async def list_amenities(user=Depends(get_current_user)):
    items = await db.amenities.find({}, {"_id": 0}).to_list(200)
    return items


@router.post("")
async def create_amenity(data: AmenityInput, user=Depends(require_role("admin"))):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.amenities.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/{id}")
async def update_amenity(id: str, data: AmenityInput, user=Depends(require_role("admin"))):
    res = await db.amenities.update_one({"id": id}, {"$set": data.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Amenity no encontrado")
    updated = await db.amenities.find_one({"id": id}, {"_id": 0})
    return updated


@router.delete("/{id}")
async def delete_amenity(id: str, user=Depends(require_role("admin"))):
    result = await db.amenities.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    await db.room_type_amenities.delete_many({"amenity_id": id})
    await db.room_amenities.delete_many({"amenity_id": id})
    return {"message": "Eliminado"}
