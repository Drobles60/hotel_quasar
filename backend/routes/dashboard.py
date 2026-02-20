from fastapi import APIRouter, Depends
from database import db
from auth import get_current_user
from datetime import datetime, timezone

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
async def get_stats(user=Depends(get_current_user)):
    total_rooms = await db.rooms.count_documents({})
    occupied = await db.rooms.count_documents({"status": "ocupada"})
    available = await db.rooms.count_documents({"status": "disponible"})
    reserved = await db.rooms.count_documents({"status": "reservada"})
    maintenance = await db.rooms.count_documents({"status": {"$in": ["limpieza", "mantenimiento"]}})

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_checkins = await db.reservations.count_documents({
        "check_in": today,
        "status": {"$in": ["confirmada", "en_curso"]}
    })
    today_checkouts = await db.reservations.count_documents({
        "check_out": today,
        "status": "en_curso"
    })

    now = datetime.now(timezone.utc)
    month_start = f"{now.year}-{now.month:02d}-01"
    month_reservations = await db.reservations.find({
        "created_at": {"$gte": month_start},
        "status": {"$ne": "cancelada"}
    }, {"_id": 0}).to_list(1000)
    monthly_revenue = sum(r.get("total_price", 0) for r in month_reservations)

    recent = await db.reservations.find(
        {}, {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)

    type_ids = list(set(r.get("room_type_id", "") for r in recent))
    types = await db.room_types.find({"id": {"$in": type_ids}}, {"_id": 0}).to_list(100)
    type_map = {t["id"]: t["name"] for t in types}
    for r in recent:
        r["room_type_name"] = type_map.get(r.get("room_type_id", ""), "")

    occupancy_rate = round((occupied / total_rooms * 100), 1) if total_rooms > 0 else 0

    return {
        "total_rooms": total_rooms,
        "occupied": occupied,
        "available": available,
        "reserved": reserved,
        "maintenance": maintenance,
        "today_checkins": today_checkins,
        "today_checkouts": today_checkouts,
        "monthly_revenue": monthly_revenue,
        "occupancy_rate": occupancy_rate,
        "recent_reservations": recent
    }
