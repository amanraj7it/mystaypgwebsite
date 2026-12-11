from datetime import datetime, timezone
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.dependencies import (
    assert_property_in_scope,
    get_scoped_property_ids,
    require_manager_permission,
    require_roles,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc, to_object_id
from app.schemas.tenancies import CheckInRequest, CheckOutRequest
from app.services.audit_service import log_audit

router = APIRouter(prefix="/tenancies", tags=["Tenancies"])


@router.get("")
async def list_tenancies(
    property_id: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    if not prop_oids:
        return success_response(data=[], message="Tenancies fetched")

    query: Dict[str, Any] = {"property_id": {"$in": prop_oids}}
    if status_filter:
        query["status"] = status_filter

    tenancies = await db.tenancies.find(query).sort("check_in_date", -1).to_list(length=1000)

    stu_ids = list({t["student_id"] for t in tenancies})
    room_ids = list({t["room_id"] for t in tenancies})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=1000) if stu_ids else []
    rooms = await db.rooms.find({"_id": {"$in": room_ids}}).to_list(length=1000) if room_ids else []
    props = await db.properties.find({"_id": {"$in": prop_oids}}).to_list(length=200)

    stu_map = {str(s["_id"]): s for s in students}
    room_map = {str(r["_id"]): r for r in rooms}
    prop_map = {str(p["_id"]): p for p in props}

    result = []
    for t in tenancies:
        item = serialize_doc(t)
        stu = stu_map.get(item["student_id"], {})
        rm = room_map.get(item["room_id"], {})
        pr = prop_map.get(item["property_id"], {})
        item["student_name"] = stu.get("name", "")
        item["student_email"] = stu.get("email", "")
        item["student_phone"] = stu.get("phone", "")
        item["room_number"] = rm.get("room_number", "")
        item["property_name"] = pr.get("name", "")
        result.append(item)

    return success_response(data=result, message="Tenancies fetched")


@router.post("/check-in", status_code=status.HTTP_201_CREATED)
async def check_in_student(
    payload: CheckInRequest,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_students")),
):
    db = get_database()
    prop_oid = await assert_property_in_scope(current_user, payload.property_id)
    stu_oid = to_object_id(payload.student_id, "student_id")
    room_oid = to_object_id(payload.room_id, "room_id")

    student = await db.users.find_one({"_id": stu_oid, "role": "student"})
    if not student or not student.get("is_active", True):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active student not found")

    existing_active = await db.tenancies.find_one({"student_id": stu_oid, "status": "active"})
    if existing_active:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Student already has an active tenancy")

    room = await db.rooms.find_one({"_id": room_oid, "property_id": prop_oid, "is_active": True})
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found in selected property")

    beds = room.get("beds", [])
    target_bed = next((b for b in beds if b["bed_number"] == payload.bed_id), None)
    if not target_bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found in room")
    if target_bed.get("status") != "vacant":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Selected bed is already occupied")

    target_bed["status"] = "occupied"
    target_bed["student_id"] = stu_oid
    await db.rooms.update_one({"_id": room_oid}, {"$set": {"beds": beds}})
    await db.users.update_one({"_id": stu_oid}, {"$set": {"assigned_property_ids": [prop_oid]}})

    tenancy_doc = {
        "student_id": stu_oid,
        "property_id": prop_oid,
        "room_id": room_oid,
        "bed_id": payload.bed_id,
        "check_in_date": payload.check_in_date,
        "check_out_date": None,
        "status": "active",
        "monthly_rent": float(payload.monthly_rent),
        "security_deposit": float(payload.security_deposit),
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.tenancies.insert_one(tenancy_doc)
    created = await db.tenancies.find_one({"_id": res.inserted_id})
    await log_audit(
        current_user["_id"],
        "check_in",
        "tenancy",
        res.inserted_id,
        {"student_id": str(stu_oid), "room": room["room_number"], "bed": payload.bed_id},
    )
    return success_response(data=serialize_doc(created), message="Student checked in successfully")


@router.post("/{tenancy_id}/check-out")
async def check_out_student(
    tenancy_id: str,
    payload: CheckOutRequest,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_students")),
):
    db = get_database()
    ten_oid = to_object_id(tenancy_id, "tenancy_id")
    tenancy = await db.tenancies.find_one({"_id": ten_oid})
    if not tenancy:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tenancy not found")

    await assert_property_in_scope(current_user, tenancy["property_id"])
    if tenancy.get("status") != "active":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tenancy is already checked out")

    check_out_date = payload.check_out_date or datetime.now(timezone.utc).date().isoformat()
    await db.tenancies.update_one(
        {"_id": ten_oid},
        {"$set": {"status": "checked_out", "check_out_date": check_out_date}},
    )

    room = await db.rooms.find_one({"_id": tenancy["room_id"]})
    if room:
        beds = room.get("beds", [])
        for b in beds:
            if b["bed_number"] == tenancy.get("bed_id"):
                b["status"] = "vacant"
                b["student_id"] = None
        await db.rooms.update_one({"_id": room["_id"]}, {"$set": {"beds": beds}})

    pending_invoices = await db.rent_invoices.find(
        {"tenancy_id": ten_oid, "status": {"$in": ["pending", "partial", "overdue"]}}
    ).to_list(length=100)
    final_dues = sum(max(0.0, inv["amount"] - inv.get("paid_amount", 0.0)) for inv in pending_invoices)

    updated = await db.tenancies.find_one({"_id": ten_oid})
    await log_audit(
        current_user["_id"],
        "check_out",
        "tenancy",
        ten_oid,
        {"check_out_date": check_out_date, "final_dues": final_dues},
    )
    data = serialize_doc(updated)
    data["final_dues"] = round(final_dues, 2)
    data["pending_invoices_count"] = len(pending_invoices)
    return success_response(data=data, message="Student checked out and bed vacated")
