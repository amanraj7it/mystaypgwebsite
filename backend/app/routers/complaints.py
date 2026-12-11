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
from app.schemas.operations import ComplaintCreate, ComplaintUpdate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/complaints", tags=["Complaints"])


@router.get("")
async def list_complaints(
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
            return success_response(data=[], message="Complaints fetched")
        query["property_id"] = {"$in": prop_oids}

    if status_filter:
        query["status"] = status_filter

    complaints = await db.complaints.find(query).sort("created_at", -1).to_list(length=1000)
    stu_ids = list({c["student_id"] for c in complaints})
    prop_ids = list({c["property_id"] for c in complaints if c.get("property_id")})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=1000) if stu_ids else []
    props = await db.properties.find({"_id": {"$in": prop_ids}}).to_list(length=200) if prop_ids else []

    stu_map = {str(s["_id"]): s["name"] for s in students}
    prop_map = {str(p["_id"]): p["name"] for p in props}

    result = []
    for c in complaints:
        item = serialize_doc(c)
        item["student_name"] = stu_map.get(item["student_id"], "")
        item["property_name"] = prop_map.get(item.get("property_id", ""), "")
        result.append(item)

    return success_response(data=result, message="Complaints fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_complaint(
    payload: ComplaintCreate,
    current_user: Dict[str, Any] = Depends(require_roles("student")),
):
    db = get_database()
    tenancy = await db.tenancies.find_one({"student_id": current_user["_id"], "status": "active"})
    prop_oid = None
    if tenancy:
        prop_oid = tenancy["property_id"]
    elif current_user.get("assigned_property_ids"):
        prop_oid = current_user["assigned_property_ids"][0]
    if not prop_oid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must be assigned to a building before raising a complaint",
        )

    doc = {
        "student_id": current_user["_id"],
        "property_id": prop_oid,
        "category": payload.category.strip(),
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "status": "pending",
        "assigned_to": None,
        "resolution_notes": "",
        "created_at": datetime.now(timezone.utc),
        "resolved_at": None,
    }
    res = await db.complaints.insert_one(doc)
    created = await db.complaints.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "complaint", res.inserted_id, {"title": doc["title"]})
    return success_response(data=serialize_doc(created), message="Complaint submitted")


@router.patch("/{complaint_id}")
async def update_complaint(
    complaint_id: str,
    payload: ComplaintUpdate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_complaints")),
):
    db = get_database()
    comp_oid = to_object_id(complaint_id, "complaint_id")
    comp = await db.complaints.find_one({"_id": comp_oid})
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    await assert_property_in_scope(current_user, comp["property_id"])
    updates: Dict[str, Any] = {}
    if payload.status is not None:
        updates["status"] = payload.status
        if payload.status == "resolved":
            updates["resolved_at"] = datetime.now(timezone.utc)
    if payload.assigned_to is not None:
        updates["assigned_to"] = payload.assigned_to
    if payload.resolution_notes is not None:
        updates["resolution_notes"] = payload.resolution_notes.strip()

    if updates:
        await db.complaints.update_one({"_id": comp_oid}, {"$set": updates})
        await log_audit(current_user["_id"], "update", "complaint", comp_oid, {"status": updates.get("status")})

    updated = await db.complaints.find_one({"_id": comp_oid})
    return success_response(data=serialize_doc(updated), message="Complaint updated")
