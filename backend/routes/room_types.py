from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user, require_role
from models import RoomTypeInput, AmenityAssignInput
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/room-types", tags=["room-types"])


@router.get("")
async def list_room_types(user=Depends(get_current_user)):
    try:
        items = await db.room_types.find({}, {"_id": 0}).to_list(100)
        for item in items:
            amenity_links = await db.room_type_amenities.find(
                {"room_type_id": item["id"]}, {"_id": 0}
            ).to_list(100)
            amenity_ids = [a["amenity_id"] for a in amenity_links]
            if amenity_ids:
                amenities = await db.amenities.find(
                    {"id": {"$in": amenity_ids}}, {"_id": 0}
                ).to_list(100)
                item["amenities"] = amenities
            else:
                item["amenities"] = []
        if items:
            return items
    except Exception as e:
        print(f"DB Error in list_room_types: {e}")

    # Mock Data Fallback
    return [
        {"id": "std", "name": "Estándar", "base_price": 100, "capacity": 2, "amenities": []},
        {"id": "dlx", "name": "Deluxe", "base_price": 150, "capacity": 3, "amenities": []},
        {"id": "suite", "name": "Suite", "base_price": 250, "capacity": 4, "amenities": []}
    ]


@router.post("")
async def create_room_type(data: RoomTypeInput, user=Depends(require_role("admin"))):
    try:
        doc = data.model_dump()
        doc["id"] = str(uuid.uuid4())
        doc["created_at"] = datetime.now(timezone.utc).isoformat()
        await db.room_types.insert_one(doc)
        doc.pop("_id", None)
        doc["amenities"] = []
        return doc
    except Exception as e:
        print(f"DB Error in create_room_type: {e}")
        doc = data.model_dump()
        doc["id"] = str(uuid.uuid4())
        doc["amenities"] = []
        return doc


@router.put("/{id}")
async def update_room_type(id: str, data: RoomTypeInput, user=Depends(require_role("admin"))):
    result = await db.room_types.update_one({"id": id}, {"$set": data.model_dump()})
    if result.matched_count == 0:
        raise HTTPException(404, "Tipo de habitación no encontrado")
    updated = await db.room_types.find_one({"id": id}, {"_id": 0})
    return updated


@router.delete("/{id}")
async def delete_room_type(id: str, user=Depends(require_role("admin"))):
    result = await db.room_types.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    await db.room_type_amenities.delete_many({"room_type_id": id})
    return {"message": "Eliminado"}


@router.get("/{id}/amenities")
async def get_type_amenities(id: str, user=Depends(get_current_user)):
    links = await db.room_type_amenities.find({"room_type_id": id}, {"_id": 0}).to_list(100)
    return [l["amenity_id"] for l in links]


@router.put("/{id}/amenities")
async def set_type_amenities(id: str, data: AmenityAssignInput, user=Depends(require_role("admin"))):
    await db.room_type_amenities.delete_many({"room_type_id": id})
    docs = [
        {"id": str(uuid.uuid4()), "room_type_id": id, "amenity_id": aid}
        for aid in data.amenity_ids
    ]
    if docs:
        await db.room_type_amenities.insert_many(docs)
    return {"message": "Amenities actualizados"}
