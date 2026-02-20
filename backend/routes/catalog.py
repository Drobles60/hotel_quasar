from fastapi import APIRouter, Query, HTTPException
from database import db
from datetime import datetime, timedelta
from typing import Optional

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


@router.get("")
async def get_catalog(
    capacity: Optional[int] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    amenities: Optional[str] = None,
    check_in: Optional[str] = None,
    check_out: Optional[str] = None
):
    query = {}
    if capacity:
        query["base_capacity"] = {"$gte": capacity}

    room_types = await db.room_types.find(query, {"_id": 0}).to_list(100)

    result = []
    for rt in room_types:
        links = await db.room_type_amenities.find(
            {"room_type_id": rt["id"]}, {"_id": 0}
        ).to_list(100)
        amenity_ids = [l["amenity_id"] for l in links]
        if amenity_ids:
            rt_amenities = await db.amenities.find(
                {"id": {"$in": amenity_ids}}, {"_id": 0}
            ).to_list(100)
        else:
            rt_amenities = []

        if amenities:
            filter_names = [a.strip().lower() for a in amenities.split(",")]
            rt_amenity_names = [a["name"].lower() for a in rt_amenities]
            if not all(fn in rt_amenity_names for fn in filter_names):
                continue

        rate = await db.rates.find_one({"room_type_id": rt["id"]}, {"_id": 0})
        base_price = rate["base_price"] if rate else 0

        pricing = None
        if check_in and check_out and rate:
            pricing = await _calculate_price(rt["id"], check_in, check_out, rate)

        if min_price and base_price < min_price:
            continue
        if max_price and base_price > max_price:
            continue

        available_count = await db.rooms.count_documents({
            "room_type_id": rt["id"], "status": "disponible"
        })

        result.append({
            **rt,
            "amenities": rt_amenities,
            "base_price": base_price,
            "weekend_price": rate.get("weekend_price", 0) if rate else 0,
            "available_rooms": available_count,
            "pricing": pricing
        })

    return result


@router.get("/calculate-price")
async def calculate_price(
    room_type_id: str,
    check_in: str,
    check_out: str
):
    rate = await db.rates.find_one({"room_type_id": room_type_id}, {"_id": 0})
    if not rate:
        raise HTTPException(400, "Sin tarifa configurada para este tipo")
    result = await _calculate_price(room_type_id, check_in, check_out, rate)
    return result


async def _calculate_price(room_type_id, check_in_str, check_out_str, rate):
    try:
        check_in = datetime.strptime(check_in_str, "%Y-%m-%d")
        check_out = datetime.strptime(check_out_str, "%Y-%m-%d")
    except ValueError:
        return {"error": "Formato de fecha inválido"}

    nights = (check_out - check_in).days
    if nights <= 0:
        return {"error": "Fechas inválidas", "nights": 0, "total": 0}

    base_price = rate["base_price"]
    weekend_price = rate.get("weekend_price", 0) or base_price

    seasons = await db.seasons.find({"is_active": True}, {"_id": 0}).to_list(100)
    overrides = await db.date_overrides.find(
        {"room_type_id": room_type_id}, {"_id": 0}
    ).to_list(500)
    override_map = {o["date"]: o["price"] for o in overrides}

    total = 0
    breakdown = []
    current = check_in

    while current < check_out:
        date_str = current.strftime("%Y-%m-%d")
        day_of_week = current.weekday()

        if date_str in override_map:
            price = override_map[date_str]
            reason = "Override"
        else:
            season_price = None
            for season in seasons:
                s_start = datetime.strptime(season["start_date"], "%Y-%m-%d")
                s_end = datetime.strptime(season["end_date"], "%Y-%m-%d")
                if s_start <= current <= s_end:
                    if season.get("fixed_price", 0) > 0:
                        season_price = season["fixed_price"]
                    elif season.get("multiplier", 1.0) != 1.0:
                        season_price = base_price * season["multiplier"]
                    break

            if season_price is not None:
                price = season_price
                reason = "Temporada"
            elif day_of_week in (4, 5):
                price = weekend_price
                reason = "Fin de semana"
            else:
                price = base_price
                reason = "Tarifa base"

        breakdown.append({"date": date_str, "price": price, "reason": reason})
        total += price
        current += timedelta(days=1)

    return {
        "nights": nights,
        "total": total,
        "average_per_night": round(total / nights, 0) if nights > 0 else 0,
        "breakdown": breakdown
    }
