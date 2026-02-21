from fastapi import APIRouter, Depends, HTTPException, Request
from database import db
from auth import get_current_user, require_role
from audit_helper import log_audit
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/products", tags=["products"])


class ProductInput(BaseModel):
    name: str
    category: str = "minibar"
    price: float
    description: str = ""
    is_active: bool = True


@router.get("")
async def list_products(
    category: Optional[str] = None,
    active_only: bool = True,
    user=Depends(get_current_user)
):
    query = {}
    if category:
        query["category"] = category
    if active_only:
        query["is_active"] = True
    items = await db.products.find(query, {"_id": 0}).sort("category", 1).to_list(500)
    return items


@router.post("", status_code=201)
async def create_product(data: ProductInput, user=Depends(require_role("admin"))):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    await log_audit(user["id"], user["name"], "crear_producto", "product", doc["id"], {"name": doc["name"]})
    return doc


@router.put("/{id}")
async def update_product(id: str, data: ProductInput, user=Depends(require_role("admin"))):
    res = await db.products.update_one({"id": id}, {"$set": data.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Producto no encontrado")
    updated = await db.products.find_one({"id": id}, {"_id": 0})
    await log_audit(user["id"], user["name"], "editar_producto", "product", id, {"name": data.name})
    return updated


@router.delete("/{id}")
async def delete_product(id: str, user=Depends(require_role("admin"))):
    result = await db.products.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    await log_audit(user["id"], user["name"], "eliminar_producto", "product", id)
    return {"message": "Eliminado"}
