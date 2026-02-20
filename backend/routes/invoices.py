from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import get_current_user, require_role
from models import InvoiceInput, PaymentInput
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/invoices", tags=["invoices"])


@router.get("/{reservation_id}")
async def get_invoice(reservation_id: str, user=Depends(get_current_user)):
    invoice = await db.invoices.find_one({"reservation_id": reservation_id}, {"_id": 0})
    if not invoice:
        reservation = await db.reservations.find_one({"id": reservation_id}, {"_id": 0})
        if not reservation:
            raise HTTPException(404, "Reserva no encontrada")
        settings = await db.settings.find_one({"id": "hotel_settings"}, {"_id": 0})
        tax_rate = settings.get("tax_rate", 19.0) if settings else 19.0
        subtotal = reservation.get("total_price", 0)
        tax_amount = round(subtotal * tax_rate / 100, 0)
        invoice = {
            "id": str(uuid.uuid4()),
            "reservation_id": reservation_id,
            "subtotal": subtotal,
            "tax_rate": tax_rate,
            "tax_amount": tax_amount,
            "discount": 0,
            "total": subtotal + tax_amount,
            "status": "pendiente",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.invoices.insert_one(invoice)
        invoice.pop("_id", None)

    payments = await db.payments.find({"invoice_id": invoice["id"]}, {"_id": 0}).to_list(100)
    paid = sum(p["amount"] for p in payments)
    invoice["paid"] = paid
    invoice["balance"] = invoice["total"] - paid
    invoice["payments"] = payments

    reservation = await db.reservations.find_one({"id": reservation_id}, {"_id": 0})
    invoice["reservation"] = reservation

    return invoice


@router.put("/{id}")
async def update_invoice(id: str, data: InvoiceInput, user=Depends(get_current_user)):
    tax_amount = round(data.subtotal * data.tax_rate / 100, 0)
    total = data.subtotal + tax_amount - data.discount
    update = {
        "subtotal": data.subtotal,
        "tax_rate": data.tax_rate,
        "tax_amount": tax_amount,
        "discount": data.discount,
        "total": total
    }
    res = await db.invoices.update_one({"id": id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Factura no encontrada")
    updated = await db.invoices.find_one({"id": id}, {"_id": 0})
    return updated


@router.post("/payments", status_code=201)
async def create_payment(data: PaymentInput, user=Depends(get_current_user)):
    invoice = await db.invoices.find_one({"id": data.invoice_id}, {"_id": 0})
    if not invoice:
        raise HTTPException(404, "Factura no encontrada")

    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["date"] = datetime.now(timezone.utc).isoformat()
    doc["created_by"] = user.get("id", "")
    await db.payments.insert_one(doc)
    doc.pop("_id", None)

    payments = await db.payments.find({"invoice_id": data.invoice_id}, {"_id": 0}).to_list(100)
    paid = sum(p["amount"] for p in payments)

    if paid >= invoice["total"]:
        await db.invoices.update_one({"id": data.invoice_id}, {"$set": {"status": "pagado"}})
    elif paid > 0:
        await db.invoices.update_one({"id": data.invoice_id}, {"$set": {"status": "parcial"}})

    return doc
