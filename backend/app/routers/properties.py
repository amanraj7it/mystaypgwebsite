from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.dependencies import (
    assert_property_in_scope,
    get_scoped_property_ids,
    require_roles,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc, serialize_docs
from app.schemas.properties import PropertyCreate, PropertyUpdate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("")
async def list_properties(
    include_inactive: bool = Query(default=False),
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    db = get_database()
    prop_ids = await get_scoped_property_ids(current_user)
    if not prop_ids:
        return success_response(data=[], message="Properties fetched")

    query: Dict[str, Any] = {"_id": {"$in": prop_ids}}
    if not include_inactive:
        query["is_active"] = True

    props = await db.properties.find(query).sort("created_at", -1).to_list(length=200)
    enriched: List[Dict[str, Any]] = []
    for p in props:
        item = serialize_doc(p)
        rooms = await db.rooms.find({"property_id": p["_id"], "is_active": True}).to_list(length=500)
        total_beds = sum(len(r.get("beds", [])) for r in rooms)
        occupied_beds = sum(
            1 for r in rooms for b in r.get("beds", []) if b.get("status") == "occupied"
        )
        item["total_rooms"] = len(rooms)
        item["total_beds"] = total_beds
        item["occupied_beds"] = occupied_beds
        item["vacant_beds"] = max(0, total_beds - occupied_beds)
        item["occupancy_rate"] = round((occupied_beds / total_beds) * 100, 1) if total_beds else 0.0
        enriched.append(item)

    return success_response(data=enriched, message="Properties fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_property(
    payload: PropertyCreate,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    doc = {
        "owner_id": current_user["_id"],
        "name": payload.name.strip(),
        "address": payload.address.strip(),
        "city": payload.city.strip(),
        "total_floors": payload.total_floors,
        "contact_number": payload.contact_number.strip(),
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.properties.insert_one(doc)
    created = await db.properties.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "property", res.inserted_id, {"name": doc["name"]})
    return success_response(data=serialize_doc(created), message="Property created")


@router.get("/{property_id}")
async def get_property(
    property_id: str,
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    prop_oid = await assert_property_in_scope(current_user, property_id)
    db = get_database()
    prop = await db.properties.find_one({"_id": prop_oid})
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    return success_response(data=serialize_doc(prop), message="Property fetched")


@router.patch("/{property_id}")
async def update_property(
    property_id: str,
    payload: PropertyUpdate,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    prop_oid = await assert_property_in_scope(current_user, property_id)
    db = get_database()
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        prop = await db.properties.find_one({"_id": prop_oid})
        return success_response(data=serialize_doc(prop), message="No changes supplied")

    await db.properties.update_one({"_id": prop_oid}, {"$set": updates})
    updated = await db.properties.find_one({"_id": prop_oid})
    await log_audit(current_user["_id"], "update", "property", prop_oid, updates)
    return success_response(data=serialize_doc(updated), message="Property updated")


@router.delete("/{property_id}")
async def deactivate_property(
    property_id: str,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    prop_oid = await assert_property_in_scope(current_user, property_id)
    db = get_database()
    await db.properties.update_one({"_id": prop_oid}, {"$set": {"is_active": False}})
    await log_audit(current_user["_id"], "deactivate", "property", prop_oid, {})
    return success_response(data={"id": str(prop_oid), "is_active": False}, message="Property deactivated")
