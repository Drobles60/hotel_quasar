from fastapi import APIRouter, Depends, HTTPException, Query
from database import db
from auth import get_current_user, require_role
from models import ReservationInput, ReservationStatusInput
import uuid
from datetime import datetime, timezone
from typing import Optional

router = APIRouter(prefix="/api/reservations", tags=["reservations"])


@router.get("")
async def list_reservations(
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    user=Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if search:
        query["$or"] = [
            {"guest_name": {"$regex": search, "$options": "i"}},
            {"guest_email": {"$regex": search, "$options": "i"}},
        ]

    total = await db.reservations.count_documents(query)
    skip = (page - 1) * limit
    items = await db.reservations.find(query, {"_id": 0}).sort(
        "created_at", -1
    ).skip(skip).limit(limit).to_list(limit)

    type_ids = list(set(r.get("room_type_id", "") for r in items))
    types = await db.room_types.find({"id": {"$in": type_ids}}, {"_id": 0}).to_list(100)
    type_map = {t["id"]: t["name"] for t in types}

    room_ids = list(set(r.get("room_id", "") for r in items if r.get("room_id")))
    rooms = await db.rooms.find({"id": {"$in": room_ids}}, {"_id": 0}).to_list(100)
    room_map = {r["id"]: r["number"] for r in rooms}

    for item in items:
        item["room_type_name"] = type_map.get(item.get("room_type_id", ""), "")
        item["room_number"] = room_map.get(item.get("room_id", ""), "Sin asignar")

    return {"items": items, "total": total, "page": page, "limit": limit}


@router.get("/calendar")
async def reservation_calendar(
    month: int = None,
    year: int = None,
    user=Depends(get_current_user)
):
    now = datetime.now(timezone.utc)
    m = month or now.month
    y = year or now.year

    start = f"{y}-{m:02d}-01"
    if m == 12:
        end = f"{y + 1}-01-01"
    else:
        end = f"{y}-{m + 1:02d}-01"

    reservations = await db.reservations.find({
        "status": {"$in": ["confirmada", "en_curso"]},
        "check_in": {"$lt": end},
        "check_out": {"$gt": start}
    }, {"_id": 0}).to_list(500)

    rooms = await db.rooms.find({}, {"_id": 0}).to_list(200)
    return {"reservations": reservations, "rooms": rooms, "month": m, "year": y}


@router.post("", status_code=201)
async def create_reservation(data: ReservationInput, user=Depends(get_current_user)):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["status"] = "pendiente"
    doc["created_by"] = user.get("id", "")
    doc["created_at"] = datetime.now(timezone.utc).isoformat()

    if not doc.get("total_price") or doc["total_price"] == 0:
        from routes.catalog import _calculate_price
        rate = await db.rates.find_one({"room_type_id": doc["room_type_id"]}, {"_id": 0})
        if rate:
            pricing = await _calculate_price(doc["room_type_id"], doc["check_in"], doc["check_out"], rate)
            doc["total_price"] = pricing.get("total", 0)

    await db.reservations.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/{id}")
async def update_reservation(id: str, data: ReservationInput, user=Depends(get_current_user)):
    update = data.model_dump()
    res = await db.reservations.update_one({"id": id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Reserva no encontrada")
    updated = await db.reservations.find_one({"id": id}, {"_id": 0})
    return updated


@router.put("/{id}/status")
async def update_reservation_status(id: str, data: ReservationStatusInput, user=Depends(get_current_user)):
    valid = ["pendiente", "confirmada", "cancelada", "no_show", "en_curso", "finalizada"]
    if data.status not in valid:
        raise HTTPException(400, f"Estado inválido. Opciones: {', '.join(valid)}")

    update = {"status": data.status}

    if data.status == "confirmada" and data.room_id:
        room = await db.rooms.find_one({"id": data.room_id}, {"_id": 0})
        if not room:
            raise HTTPException(400, "Habitación no encontrada")
        if room["status"] != "disponible":
            raise HTTPException(400, "La habitación no está disponible")
        update["room_id"] = data.room_id
        await db.rooms.update_one({"id": data.room_id}, {"$set": {"status": "reservada"}})

    if data.status == "en_curso":
        reservation = await db.reservations.find_one({"id": id}, {"_id": 0})
        if reservation and reservation.get("room_id"):
            await db.rooms.update_one(
                {"id": reservation["room_id"]}, {"$set": {"status": "ocupada"}}
            )

    if data.status in ("finalizada", "cancelada", "no_show"):
        reservation = await db.reservations.find_one({"id": id}, {"_id": 0})
        if reservation and reservation.get("room_id"):
            await db.rooms.update_one(
                {"id": reservation["room_id"]}, {"$set": {"status": "disponible"}}
            )

    res = await db.reservations.update_one({"id": id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Reserva no encontrada")

    updated = await db.reservations.find_one({"id": id}, {"_id": 0})
    return updated


@router.delete("/{id}")
async def delete_reservation(id: str, user=Depends(require_role("admin"))):
    reservation = await db.reservations.find_one({"id": id}, {"_id": 0})
    if reservation and reservation.get("room_id"):
        await db.rooms.update_one(
            {"id": reservation["room_id"]}, {"$set": {"status": "disponible"}}
        )
    result = await db.reservations.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    return {"message": "Eliminado"}
