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
from app.schemas.operations import VisitorCreate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/visitors", tags=["Visitors"])


@router.get("")
async def list_visitors(
    property_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    if not prop_oids:
        return success_response(data=[], message="Visitors fetched")

    visitors = await db.visitors.find({"property_id": {"$in": prop_oids}}).sort("in_time", -1).to_list(length=500)
    stu_ids = list({v["student_id"] for v in visitors if v.get("student_id")})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=500) if stu_ids else []
    props = await db.properties.find({"_id": {"$in": prop_oids}}).to_list(length=200)

    stu_map = {str(s["_id"]): s["name"] for s in students}
    prop_map = {str(p["_id"]): p["name"] for p in props}

    result = []
    for v in visitors:
        item = serialize_doc(v)
        item["student_name"] = stu_map.get(item.get("student_id", ""), "")
        item["property_name"] = prop_map.get(item["property_id"], "")
        result.append(item)
    return success_response(data=result, message="Visitors fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_visitor(
    payload: VisitorCreate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_visitors")),
):
    prop_oid = await assert_property_in_scope(current_user, payload.property_id)
    db = get_database()
    stu_oid = to_object_id(payload.student_id, "student_id")
    student = await db.users.find_one({"_id": stu_oid, "role": "student"})
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    in_time = datetime.fromisoformat(payload.in_time) if payload.in_time else datetime.now(timezone.utc)
    doc = {
        "property_id": prop_oid,
        "student_id": stu_oid,
        "visitor_name": payload.visitor_name.strip(),
        "relation": payload.relation.strip(),
        "phone": payload.phone.strip(),
        "in_time": in_time,
        "out_time": None,
        "purpose": payload.purpose.strip(),
        "recorded_by": current_user["_id"],
    }
    res = await db.visitors.insert_one(doc)
    created = await db.visitors.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "visitor", res.inserted_id, {"visitor": doc["visitor_name"]})
    return success_response(data=serialize_doc(created), message="Visitor logged")


@router.patch("/{visitor_id}/checkout")
async def mark_visitor_out(
    visitor_id: str,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_visitors")),
):
    db = get_database()
    v_oid = to_object_id(visitor_id, "visitor_id")
    visitor = await db.visitors.find_one({"_id": v_oid})
    if not visitor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visitor record not found")

    await assert_property_in_scope(current_user, visitor["property_id"])
    now = datetime.now(timezone.utc)
    await db.visitors.update_one({"_id": v_oid}, {"$set": {"out_time": now}})
    updated = await db.visitors.find_one({"_id": v_oid})
    await log_audit(current_user["_id"], "checkout", "visitor", v_oid, {})
    return success_response(data=serialize_doc(updated), message="Visitor out-time recorded")
