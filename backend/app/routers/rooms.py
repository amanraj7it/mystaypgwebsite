from typing import Any, Dict, List, Optional
from bson import ObjectId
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
from app.schemas.rooms import BedAssignRequest, RoomCreate, RoomUpdate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/rooms", tags=["Rooms"])

BED_COUNT_BY_TYPE = {"single": 1, "double": 2, "triple": 3, "quad": 4}


def _build_beds(room_type: str) -> List[Dict[str, Any]]:
    count = BED_COUNT_BY_TYPE[room_type]
    return [{"bed_number": f"B{i}", "status": "vacant", "student_id": None} for i in range(1, count + 1)]


@router.get("")
async def list_rooms(
    property_id: Optional[str] = Query(default=None),
    include_inactive: bool = Query(default=False),
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    if not prop_oids:
        return success_response(data=[], message="Rooms fetched")

    query: Dict[str, Any] = {"property_id": {"$in": prop_oids}}
    if not include_inactive:
        query["is_active"] = True

    rooms = await db.rooms.find(query).sort([("floor", 1), ("room_number", 1)]).to_list(length=1000)
    props = await db.properties.find({"_id": {"$in": prop_oids}}).to_list(length=200)
    prop_map = {str(p["_id"]): p["name"] for p in props}

    # Fetch student names for occupied beds
    student_ids = {
        b["student_id"]
        for r in rooms
        for b in r.get("beds", [])
        if b.get("student_id")
    }
    student_map: Dict[str, str] = {}
    if student_ids:
        students = await db.users.find({"_id": {"$in": list(student_ids)}}, {"name": 1}).to_list(length=1000)
        student_map = {str(s["_id"]): s["name"] for s in students}

    data = []
    for r in rooms:
        item = serialize_doc(r)
        item["property_name"] = prop_map.get(item["property_id"], "")
        beds = item.get("beds", [])
        for b in beds:
            b["student_name"] = student_map.get(b["student_id"]) if b.get("student_id") else None
        item["occupied_beds"] = sum(1 for b in beds if b.get("status") == "occupied")
        item["vacant_beds"] = sum(1 for b in beds if b.get("status") == "vacant")
        data.append(item)

    return success_response(data=data, message="Rooms fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_room(
    payload: RoomCreate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_rooms")),
):
    prop_oid = await assert_property_in_scope(current_user, payload.property_id)
    db = get_database()
    room_num = payload.room_number.strip()
    existing = await db.rooms.find_one({"property_id": prop_oid, "room_number": room_num})
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Room number already exists in this building")

    doc = {
        "property_id": prop_oid,
        "room_number": room_num,
        "floor": payload.floor,
        "type": payload.type,
        "beds": _build_beds(payload.type),
        "rent_amount": float(payload.rent_amount),
        "is_active": True,
    }
    res = await db.rooms.insert_one(doc)
    created = await db.rooms.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "room", res.inserted_id, {"room_number": room_num})
    return success_response(data=serialize_doc(created), message="Room created")


@router.patch("/{room_id}")
async def update_room(
    room_id: str,
    payload: RoomUpdate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_rooms")),
):
    db = get_database()
    room_oid = to_object_id(room_id, "room_id")
    room = await db.rooms.find_one({"_id": room_oid})
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    await assert_property_in_scope(current_user, room["property_id"])
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}

    if "type" in updates and updates["type"] != room.get("type"):
        if any(b.get("status") == "occupied" for b in room.get("beds", [])):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot change room type while beds are occupied",
            )
        updates["beds"] = _build_beds(updates["type"])

    if updates:
        await db.rooms.update_one({"_id": room_oid}, {"$set": updates})
        await log_audit(current_user["_id"], "update", "room", room_oid, {"fields": list(updates.keys())})

    updated = await db.rooms.find_one({"_id": room_oid})
    return success_response(data=serialize_doc(updated), message="Room updated")


@router.patch("/{room_id}/beds")
async def update_bed_status(
    room_id: str,
    payload: BedAssignRequest,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_rooms")),
):
    db = get_database()
    room_oid = to_object_id(room_id, "room_id")
    room = await db.rooms.find_one({"_id": room_oid})
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    await assert_property_in_scope(current_user, room["property_id"])
    beds = room.get("beds", [])
    target = next((b for b in beds if b["bed_number"] == payload.bed_number), None)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found in room")

    if payload.status == "vacant":
        active_tenancy = await db.tenancies.find_one(
            {"room_id": room_oid, "bed_id": payload.bed_number, "status": "active"}
        )
        if active_tenancy:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Bed has an active tenancy. Please use Check-out to vacate.",
            )
        target["status"] = "vacant"
        target["student_id"] = None
    else:
        if not payload.student_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="student_id required to occupy bed")
        stu_oid = to_object_id(payload.student_id, "student_id")
        student = await db.users.find_one({"_id": stu_oid, "role": "student"})
        if not student:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
        target["status"] = "occupied"
        target["student_id"] = stu_oid

    await db.rooms.update_one({"_id": room_oid}, {"$set": {"beds": beds}})
    await log_audit(
        current_user["_id"],
        "update_bed",
        "room",
        room_oid,
        {"bed": payload.bed_number, "status": payload.status},
    )
    updated = await db.rooms.find_one({"_id": room_oid})
    return success_response(data=serialize_doc(updated), message="Bed status updated")
