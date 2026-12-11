from datetime import datetime, timezone
from typing import Any, Dict, List
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.dependencies import (
    DEFAULT_MANAGER_PERMISSIONS,
    public_user,
    require_roles,
)
from app.core.responses import success_response
from app.core.security import hash_password
from app.core.serializers import to_object_id
from app.schemas.managers import (
    ManagerCreate,
    ManagerPermissionsUpdate,
    ManagerUpdate,
)
from app.services.audit_service import log_audit

router = APIRouter(prefix="/managers", tags=["Managers"])


async def _validate_owner_properties(owner_id: ObjectId, prop_ids: List[str]) -> List[ObjectId]:
    db = get_database()
    oids = [to_object_id(pid, "property_id") for pid in prop_ids]
    if not oids:
        return []
    count = await db.properties.count_documents({"_id": {"$in": oids}, "owner_id": owner_id})
    if count != len(set(oids)):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="One or more properties are invalid")
    return list(dict.fromkeys(oids))


@router.get("")
async def list_managers(current_user: Dict[str, Any] = Depends(require_roles("owner"))):
    db = get_database()
    managers = await db.users.find({"role": "manager"}).sort("created_at", -1).to_list(length=200)
    props = await db.properties.find({"owner_id": current_user["_id"]}).to_list(length=200)
    prop_map = {str(p["_id"]): p["name"] for p in props}

    result = []
    for m in managers:
        data = public_user(m)
        data["assigned_property_names"] = [
            prop_map.get(pid, "Unknown") for pid in data.get("assigned_property_ids", [])
        ]
        result.append(data)
    return success_response(data=result, message="Managers fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_manager(
    payload: ManagerCreate,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    assigned_oids = await _validate_owner_properties(current_user["_id"], payload.assigned_property_ids)
    perms = dict(DEFAULT_MANAGER_PERMISSIONS)
    if payload.permissions:
        for k, v in payload.permissions.items():
            if k in perms:
                perms[k] = bool(v)

    doc = {
        "name": payload.name.strip(),
        "email": email,
        "phone": payload.phone.strip(),
        "password_hash": hash_password(payload.password),
        "role": "manager",
        "assigned_property_ids": assigned_oids,
        "permissions": perms,
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.users.insert_one(doc)
    created = await db.users.find_one({"_id": res.inserted_id})
    await log_audit(
        current_user["_id"],
        "create",
        "manager",
        res.inserted_id,
        {"email": email, "assigned_property_ids": [str(x) for x in assigned_oids]},
    )
    return success_response(data=public_user(created), message="Manager created")


@router.patch("/{manager_id}")
async def update_manager(
    manager_id: str,
    payload: ManagerUpdate,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    mgr_oid = to_object_id(manager_id, "manager_id")
    mgr = await db.users.find_one({"_id": mgr_oid, "role": "manager"})
    if not mgr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Manager not found")

    updates: Dict[str, Any] = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.phone is not None:
        updates["phone"] = payload.phone.strip()
    if payload.is_active is not None:
        updates["is_active"] = payload.is_active
    if payload.assigned_property_ids is not None:
        updates["assigned_property_ids"] = await _validate_owner_properties(
            current_user["_id"], payload.assigned_property_ids
        )
    if payload.permissions is not None:
        perms = dict(DEFAULT_MANAGER_PERMISSIONS)
        perms.update(mgr.get("permissions") or {})
        for k, v in payload.permissions.items():
            if k in perms:
                perms[k] = bool(v)
        updates["permissions"] = perms

    if updates:
        await db.users.update_one({"_id": mgr_oid}, {"$set": updates})
        await log_audit(
            current_user["_id"],
            "update",
            "manager",
            mgr_oid,
            {k: ([str(x) for x in v] if k == "assigned_property_ids" else v) for k, v in updates.items()},
        )

    updated = await db.users.find_one({"_id": mgr_oid})
    return success_response(data=public_user(updated), message="Manager updated")


@router.patch("/{manager_id}/permissions")
async def update_manager_permissions(
    manager_id: str,
    payload: ManagerPermissionsUpdate,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    mgr_oid = to_object_id(manager_id, "manager_id")
    mgr = await db.users.find_one({"_id": mgr_oid, "role": "manager"})
    if not mgr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Manager not found")

    perms = dict(DEFAULT_MANAGER_PERMISSIONS)
    perms.update(mgr.get("permissions") or {})
    for k, v in payload.permissions.items():
        if k in perms:
            perms[k] = bool(v)

    await db.users.update_one({"_id": mgr_oid}, {"$set": {"permissions": perms}})
    await log_audit(current_user["_id"], "update_permissions", "manager", mgr_oid, perms)
    updated = await db.users.find_one({"_id": mgr_oid})
    return success_response(data=public_user(updated), message="Permissions updated")
