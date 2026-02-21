from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user
from audit_helper import log_audit
from pydantic import BaseModel
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/rooms", tags=["consumptions"])


class ConsumptionInput(BaseModel):
    product_id: str
    product_name: str = ""
    quantity: int = 1
    unit_price: float = 0
    notes: str = ""


@router.get("/{room_id}/consumptions")
async def list_consumptions(room_id: str, user=Depends(get_current_user)):
    items = await db.consumptions.find(
        {"room_id": room_id}, {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    total = sum(c.get("total", 0) for c in items)
    return {"items": items, "total": total}


@router.post("/{room_id}/consumptions", status_code=201)
async def add_consumption(room_id: str, data: ConsumptionInput, user=Depends(get_current_user)):
    room = await db.rooms.find_one({"id": room_id}, {"_id": 0})
    if not room:
        raise HTTPException(404, "Habitación no encontrada")

    product = await db.products.find_one({"id": data.product_id}, {"_id": 0})
    product_name = data.product_name or (product["name"] if product else "Producto")
    unit_price = data.unit_price or (product["price"] if product else 0)

    # Find active reservation for this room
    reservation = await db.reservations.find_one(
        {"room_id": room_id, "status": {"$in": ["confirmada", "en_curso"]}},
        {"_id": 0}
    )

    doc = {
        "id": str(uuid.uuid4()),
        "room_id": room_id,
        "reservation_id": reservation["id"] if reservation else "",
        "product_id": data.product_id,
        "product_name": product_name,
        "category": product.get("category", "otro") if product else "otro",
        "quantity": data.quantity,
        "unit_price": unit_price,
        "total": data.quantity * unit_price,
        "notes": data.notes,
        "created_by": user.get("id", ""),
        "created_by_name": user.get("name", ""),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.consumptions.insert_one(doc)
    doc.pop("_id", None)

    await log_audit(user["id"], user["name"], "agregar_consumo", "consumption", doc["id"],
                    {"room": room.get("number"), "product": product_name, "total": doc["total"]})
    return doc


@router.delete("/{room_id}/consumptions/{consumption_id}")
async def delete_consumption(room_id: str, consumption_id: str, user=Depends(get_current_user)):
    result = await db.consumptions.delete_one({"id": consumption_id, "room_id": room_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Consumo no encontrado")
    await log_audit(user["id"], user["name"], "eliminar_consumo", "consumption", consumption_id)
    return {"message": "Eliminado"}
