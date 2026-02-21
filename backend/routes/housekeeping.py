from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user
from audit_helper import log_audit
from pydantic import BaseModel
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/rooms", tags=["housekeeping"])


class HousekeepingStatusInput(BaseModel):
    status: str  # pendiente, en_proceso, finalizado
    notes: str = ""


@router.get("/{room_id}/housekeeping")
async def get_housekeeping(room_id: str, user=Depends(get_current_user)):
    hk = await db.housekeeping.find_one({"room_id": room_id}, {"_id": 0})
    if not hk:
        hk = {
            "id": str(uuid.uuid4()),
            "room_id": room_id,
            "status": "pendiente",
            "history": [],
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "updated_by": ""
        }
        await db.housekeeping.insert_one(hk)
        hk.pop("_id", None)
    return hk


@router.patch("/{room_id}/housekeeping")
async def update_housekeeping(room_id: str, data: HousekeepingStatusInput, user=Depends(get_current_user)):
    valid = ["pendiente", "en_proceso", "finalizado"]
    if data.status not in valid:
        raise HTTPException(400, f"Estado inválido. Opciones: {', '.join(valid)}")

    now = datetime.now(timezone.utc).isoformat()
    history_entry = {
        "status": data.status,
        "notes": data.notes,
        "changed_by": user.get("id", ""),
        "changed_by_name": user.get("name", ""),
        "changed_at": now
    }

    hk = await db.housekeeping.find_one({"room_id": room_id})
    if hk:
        await db.housekeeping.update_one(
            {"room_id": room_id},
            {
                "$set": {"status": data.status, "updated_at": now, "updated_by": user.get("name", "")},
                "$push": {"history": history_entry}
            }
        )
    else:
        await db.housekeeping.insert_one({
            "id": str(uuid.uuid4()),
            "room_id": room_id,
            "status": data.status,
            "history": [history_entry],
            "updated_at": now,
            "updated_by": user.get("name", "")
        })

    room = await db.rooms.find_one({"id": room_id}, {"_id": 0})
    await log_audit(user["id"], user["name"], "cambiar_housekeeping", "housekeeping", room_id,
                    {"room": room.get("number", "") if room else "", "status": data.status})

    updated = await db.housekeeping.find_one({"room_id": room_id}, {"_id": 0})
    return updated
