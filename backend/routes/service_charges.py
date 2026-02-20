from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user
from models import ServiceChargeInput
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/service-charges", tags=["service-charges"])


@router.get("/{reservation_id}")
async def list_charges(reservation_id: str, user=Depends(get_current_user)):
    items = await db.service_charges.find(
        {"reservation_id": reservation_id}, {"_id": 0}
    ).to_list(200)
    return items


@router.post("", status_code=201)
async def create_charge(data: ServiceChargeInput, user=Depends(get_current_user)):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["total"] = doc["quantity"] * doc["unit_price"]
    doc["created_by"] = user.get("id", "")
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.service_charges.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.delete("/{charge_id}")
async def delete_charge(charge_id: str, user=Depends(get_current_user)):
    result = await db.service_charges.delete_one({"id": charge_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Cargo no encontrado")
    return {"message": "Eliminado"}
