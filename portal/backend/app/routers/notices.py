from datetime import datetime, timezone
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.dependencies import (
    assert_property_in_scope,
    get_current_user,
    get_scoped_property_ids,
    require_manager_permission,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc, to_object_id
from app.schemas.operations import NoticeCreate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/notices", tags=["Notices"])


@router.get("")
async def list_notices(
    property_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_database()
    query: Dict[str, Any] = {}
    if current_user.get("role") == "student":
        tenancy = await db.tenancies.find_one({"student_id": current_user["_id"], "status": "active"})
        prop_oid = tenancy["property_id"] if tenancy else (
            current_user["assigned_property_ids"][0] if current_user.get("assigned_property_ids") else None
        )
        if not prop_oid:
            return success_response(data=[], message="Notices fetched")
        query["property_id"] = prop_oid
    else:
        prop_oids = await get_scoped_property_ids(current_user, property_id)
        if not prop_oids:
            return success_response(data=[], message="Notices fetched")
        query["property_id"] = {"$in": prop_oids}

    notices = await db.notices.find(query).sort("created_at", -1).to_list(length=500)
    prop_ids = list({n["property_id"] for n in notices})
    user_ids = list({n["posted_by"] for n in notices if n.get("posted_by")})
    props = await db.properties.find({"_id": {"$in": prop_ids}}).to_list(length=200) if prop_ids else []
    users = await db.users.find({"_id": {"$in": user_ids}}).to_list(length=500) if user_ids else []

    prop_map = {str(p["_id"]): p["name"] for p in props}
    user_map = {str(u["_id"]): u["name"] for u in users}

    result = []
    for n in notices:
        item = serialize_doc(n)
        item["property_name"] = prop_map.get(item["property_id"], "")
        item["posted_by_name"] = user_map.get(item.get("posted_by", ""), "Management")
        result.append(item)

    return success_response(data=result, message="Notices fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_notice(
    payload: NoticeCreate,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_notices")),
):
    prop_oid = await assert_property_in_scope(current_user, payload.property_id)
    db = get_database()
    doc = {
        "property_id": prop_oid,
        "title": payload.title.strip(),
        "body": payload.body.strip(),
        "priority": payload.priority,
        "posted_by": current_user["_id"],
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.notices.insert_one(doc)
    created = await db.notices.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "create", "notice", res.inserted_id, {"title": doc["title"]})
    return success_response(data=serialize_doc(created), message="Notice published")


@router.delete("/{notice_id}")
async def delete_notice(
    notice_id: str,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_notices")),
):
    db = get_database()
    n_oid = to_object_id(notice_id, "notice_id")
    notice = await db.notices.find_one({"_id": n_oid})
    if not notice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notice not found")
    await assert_property_in_scope(current_user, notice["property_id"])
    await db.notices.delete_one({"_id": n_oid})
    await log_audit(current_user["_id"], "delete", "notice", n_oid, {})
    return success_response(message="Notice deleted")
