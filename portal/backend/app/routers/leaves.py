from datetime import datetime, timezone
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.dependencies import (
    assert_property_in_scope,
    get_current_user,
    get_scoped_property_ids,
    require_manager_permission,
    require_roles,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc, to_object_id
from app.schemas.operations import LeaveCreate, LeaveReview
from app.services.audit_service import log_audit

router = APIRouter(prefix="/leaves", tags=["Leave Requests"])


@router.get("")
async def list_leaves(
    property_id: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_database()
    query: Dict[str, Any] = {}
    if current_user.get("role") == "student":
        query["student_id"] = current_user["_id"]
    else:
        prop_oids = await get_scoped_property_ids(current_user, property_id)
        if not prop_oids:
            return success_response(data=[], message="Leave requests fetched")
        query["property_id"] = {"$in": prop_oids}

    if status_filter:
        query["status"] = status_filter

    leaves = await db.leave_requests.find(query).sort("created_at", -1).to_list(length=500)
    stu_ids = list({l["student_id"] for l in leaves})
    prop_ids = list({l["property_id"] for l in leaves})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=500) if stu_ids else []
    props = await db.properties.find({"_id": {"$in": prop_ids}}).to_list(length=200) if prop_ids else []

    stu_map = {str(s["_id"]): s["name"] for s in students}
    prop_map = {str(p["_id"]): p["name"] for p in props}

    result = []
    for l in leaves:
        item = serialize_doc(l)
        item["student_name"] = stu_map.get(item["student_id"], "")
        item["property_name"] = prop_map.get(item["property_id"], "")
        result.append(item)

    return success_response(data=result, message="Leave requests fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_leave(
    payload: LeaveCreate,
    current_user: Dict[str, Any] = Depends(require_roles("student")),
):
    db = get_database()
    tenancy = await db.tenancies.find_one({"student_id": current_user["_id"], "status": "active"})
    prop_oid = tenancy["property_id"] if tenancy else (
        current_user["assigned_property_ids"][0] if current_user.get("assigned_property_ids") else None
    )
    if not prop_oid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No property assigned")

    doc = {
        "student_id": current_user["_id"],
        "property_id": prop_oid,
        "from_date": payload.from_date,
        "to_date": payload.to_date,
        "reason": payload.reason.strip(),
        "status": "pending",
        "reviewed_by": None,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.leave_requests.insert_one(doc)
    created = await db.leave_requests.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "leave_request", res.inserted_id, {"from": payload.from_date, "to": payload.to_date})
    return success_response(data=serialize_doc(created), message="Leave request submitted")


@router.patch("/{leave_id}")
async def review_leave(
    leave_id: str,
    payload: LeaveReview,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_leaves")),
):
    db = get_database()
    l_oid = to_object_id(leave_id, "leave_id")
    leave = await db.leave_requests.find_one({"_id": l_oid})
    if not leave:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Leave request not found")

    await assert_property_in_scope(current_user, leave["property_id"])
    await db.leave_requests.update_one(
        {"_id": l_oid},
        {"$set": {"status": payload.status, "reviewed_by": current_user["_id"]}},
    )
    updated = await db.leave_requests.find_one({"_id": l_oid})
    await log_audit(current_user["_id"], "review", "leave_request", l_oid, {"status": payload.status})
    return success_response(data=serialize_doc(updated), message=f"Leave request {payload.status}")
