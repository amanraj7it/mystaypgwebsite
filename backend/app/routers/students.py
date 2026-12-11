from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.dependencies import (
    assert_property_in_scope,
    get_scoped_property_ids,
    public_user,
    require_manager_permission,
    require_roles,
)
from app.core.responses import success_response
from app.core.security import hash_password
from app.core.serializers import to_object_id
from app.schemas.students import StudentCreate, StudentUpdate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/students", tags=["Students"])


async def _assert_student_in_scope(current_user: Dict[str, Any], student: Dict[str, Any]) -> None:
    if current_user.get("role") == "owner":
        return
    prop_oids = await get_scoped_property_ids(current_user)
    stu_props = [
        p if isinstance(p, ObjectId) else ObjectId(str(p))
        for p in (student.get("assigned_property_ids") or [])
        if ObjectId.is_valid(str(p))
    ]
    if any(p in prop_oids for p in stu_props):
        return
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student is outside your assigned buildings")


@router.get("")
async def list_students(
    property_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)

    query: Dict[str, Any] = {"role": "student"}
    if current_user.get("role") == "manager":
        if not prop_oids:
            return success_response(data=[], message="Students fetched")
        query["assigned_property_ids"] = {"$in": prop_oids}
    elif property_id:
        query["assigned_property_ids"] = {"$in": prop_oids}

    if is_active is not None:
        query["is_active"] = is_active
    if search:
        regex = {"$regex": search.strip(), "$options": "i"}
        query["$or"] = [{"name": regex}, {"email": regex}, {"phone": regex}]

    students = await db.users.find(query).sort("created_at", -1).to_list(length=1000)
    stu_oids = [s["_id"] for s in students]

    tenancies = await db.tenancies.find({"student_id": {"$in": stu_oids}, "status": "active"}).to_list(length=1000)
    tenancy_map = {str(t["student_id"]): t for t in tenancies}

    all_props = await db.properties.find({}).to_list(length=200)
    prop_map = {str(p["_id"]): p["name"] for p in all_props}
    room_ids = [t["room_id"] for t in tenancies if t.get("room_id")]
    rooms = await db.rooms.find({"_id": {"$in": room_ids}}).to_list(length=1000) if room_ids else []
    room_map = {str(r["_id"]): r["room_number"] for r in rooms}

    result: List[Dict[str, Any]] = []
    for s in students:
        item = public_user(s)
        ten = tenancy_map.get(item["id"])
        if ten:
            item["active_tenancy"] = {
                "tenancy_id": str(ten["_id"]),
                "property_id": str(ten["property_id"]),
                "property_name": prop_map.get(str(ten["property_id"]), ""),
                "room_id": str(ten["room_id"]),
                "room_number": room_map.get(str(ten["room_id"]), ""),
                "bed_id": ten.get("bed_id"),
                "monthly_rent": ten.get("monthly_rent"),
            }
        else:
            item["active_tenancy"] = None
            assigned_ids = item.get("assigned_property_ids") or []
            item["property_name"] = prop_map.get(assigned_ids[0], "") if assigned_ids else ""
        result.append(item)

    return success_response(data=result, message="Students fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_student(
    payload: StudentCreate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_students")),
):
    db = get_database()
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    assigned_oids: List[ObjectId] = []
    if payload.property_id:
        prop_oid = await assert_property_in_scope(current_user, payload.property_id)
        assigned_oids = [prop_oid]
    elif current_user.get("role") == "manager":
        mgr_props = await get_scoped_property_ids(current_user)
        if not mgr_props:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manager has no assigned building")
        assigned_oids = [mgr_props[0]]

    doc = {
        "name": payload.name.strip(),
        "email": email,
        "phone": payload.phone.strip(),
        "password_hash": hash_password(payload.password),
        "role": "student",
        "assigned_property_ids": assigned_oids,
        "emergency_contact": payload.emergency_contact or {},
        "photo_url": "",
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.users.insert_one(doc)
    created = await db.users.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "student", res.inserted_id, {"email": email})
    return success_response(data=public_user(created), message="Student registered")


@router.patch("/{student_id}")
async def update_student(
    student_id: str,
    payload: StudentUpdate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_students")),
):
    db = get_database()
    stu_oid = to_object_id(student_id, "student_id")
    student = await db.users.find_one({"_id": stu_oid, "role": "student"})
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    await _assert_student_in_scope(current_user, student)
    updates: Dict[str, Any] = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.phone is not None:
        updates["phone"] = payload.phone.strip()
    if payload.is_active is not None:
        updates["is_active"] = payload.is_active
    if payload.emergency_contact is not None:
        updates["emergency_contact"] = payload.emergency_contact
    if payload.property_id is not None:
        prop_oid = await assert_property_in_scope(current_user, payload.property_id)
        updates["assigned_property_ids"] = [prop_oid]

    if updates:
        await db.users.update_one({"_id": stu_oid}, {"$set": updates})
        await log_audit(current_user["_id"], "update", "student", stu_oid, {"fields": list(updates.keys())})

    updated = await db.users.find_one({"_id": stu_oid})
    return success_response(data=public_user(updated), message="Student updated")
