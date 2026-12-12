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
from app.schemas.operations import MaintenanceCreate, MaintenanceUpdate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/maintenance", tags=["Maintenance"])


@router.get("")
async def list_maintenance(
    property_id: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    if not prop_oids:
        return success_response(data=[], message="Maintenance tasks fetched")

    query: Dict[str, Any] = {"property_id": {"$in": prop_oids}}
    if status_filter:
        query["status"] = status_filter

    tasks = await db.maintenance_tasks.find(query).sort("created_at", -1).to_list(length=500)
    props = await db.properties.find({"_id": {"$in": prop_oids}}).to_list(length=200)
    prop_map = {str(p["_id"]): p["name"] for p in props}

    result = []
    for t in tasks:
        item = serialize_doc(t)
        item["property_name"] = prop_map.get(item["property_id"], "")
        result.append(item)
    return success_response(data=result, message="Maintenance tasks fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_maintenance(
    payload: MaintenanceCreate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_maintenance")),
):
    prop_oid = await assert_property_in_scope(current_user, payload.property_id)
    db = get_database()
    doc = {
        "property_id": prop_oid,
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "status": "open",
        "priority": payload.priority,
        "assigned_to": payload.assigned_to or "",
        "due_date": payload.due_date,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.maintenance_tasks.insert_one(doc)
    created = await db.maintenance_tasks.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "maintenance_task", res.inserted_id, {"title": doc["title"]})
    return success_response(data=serialize_doc(created), message="Maintenance task created")


@router.patch("/{task_id}")
async def update_maintenance(
    task_id: str,
    payload: MaintenanceUpdate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_maintenance")),
):
    db = get_database()
    t_oid = to_object_id(task_id, "task_id")
    task = await db.maintenance_tasks.find_one({"_id": t_oid})
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Maintenance task not found")

    await assert_property_in_scope(current_user, task["property_id"])
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if updates:
        await db.maintenance_tasks.update_one({"_id": t_oid}, {"$set": updates})
        await log_audit(current_user["_id"], "update", "maintenance_task", t_oid, updates)

    updated = await db.maintenance_tasks.find_one({"_id": t_oid})
    return success_response(data=serialize_doc(updated), message="Maintenance task updated")
