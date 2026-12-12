from typing import Any, Dict, List, Optional
from bson import ObjectId
from fastapi import Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.core.config import get_settings
from app.core.database import get_database
from app.core.serializers import serialize_doc, to_object_id

bearer_scheme = HTTPBearer(auto_error=False)

DEFAULT_MANAGER_PERMISSIONS: Dict[str, bool] = {
    "can_manage_students": True,
    "can_manage_rooms": True,
    "can_manage_rent": True,
    "can_record_payments": True,
    "can_manage_complaints": True,
    "can_manage_food": True,
    "can_manage_notices": True,
    "can_manage_visitors": True,
    "can_manage_leaves": True,
    "can_manage_maintenance": True,
    "can_view_reports": True,
}


def get_effective_permissions(user: Dict[str, Any]) -> Dict[str, bool]:
    """Return resolved permission flags for a manager user."""
    if user.get("role") == "owner":
        return {k: True for k in DEFAULT_MANAGER_PERMISSIONS}
    perms = dict(DEFAULT_MANAGER_PERMISSIONS)
    stored = user.get("permissions") or {}
    for k, v in stored.items():
        if k in perms:
            perms[k] = bool(v)
    return perms


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    """Validate Bearer JWT access token and return active user document."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided",
        )

    settings = get_settings()
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        if payload.get("type") != "access":
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type")
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
        )

    db = get_database()
    user = await db.users.find_one({"_id": to_object_id(user_id, "user_id")})
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if not user.get("is_active", True):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is inactive")

    return user


def require_roles(*roles: str):
    """Dependency factory enforcing that current user has one of the allowed roles."""
    async def role_guard(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        if current_user.get("role") not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource",
            )
        return current_user

    return role_guard


def require_manager_permission(permission_key: str):
    """Dependency ensuring managers have a specific permission enabled (owners always pass)."""
    async def perm_guard(current_user: Dict[str, Any] = Depends(require_roles("owner", "manager"))) -> Dict[str, Any]:
        if current_user.get("role") == "owner":
            return current_user
        perms = get_effective_permissions(current_user)
        if not perms.get(permission_key, False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Manager permission '{permission_key}' is disabled by owner",
            )
        return current_user

    return perm_guard


async def get_scoped_property_ids(
    current_user: Dict[str, Any],
    requested_property_id: Optional[str] = None,
) -> List[ObjectId]:
    """
    Resolve allowed property ObjectIds for owner or manager.
    - Owner: all properties owned by them (or the single requested_property_id if owned).
    - Manager: strictly assigned_property_ids (or requested_property_id if in assigned list).
    """
    db = get_database()
    role = current_user.get("role")

    if role == "owner":
        query: Dict[str, Any] = {"owner_id": current_user["_id"]}
        if requested_property_id:
            prop_oid = to_object_id(requested_property_id, "property_id")
            prop = await db.properties.find_one({"_id": prop_oid, "owner_id": current_user["_id"]})
            if not prop:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
            return [prop_oid]
        props = await db.properties.find(query, {"_id": 1}).to_list(length=500)
        return [p["_id"] for p in props]

    if role == "manager":
        assigned_raw = current_user.get("assigned_property_ids") or []
        assigned_oids: List[ObjectId] = []
        for pid in assigned_raw:
            if isinstance(pid, ObjectId):
                assigned_oids.append(pid)
            elif ObjectId.is_valid(str(pid)):
                assigned_oids.append(ObjectId(str(pid)))

        if requested_property_id:
            req_oid = to_object_id(requested_property_id, "property_id")
            if req_oid not in assigned_oids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Building is not assigned to this manager",
                )
            return [req_oid]
        return assigned_oids

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Role cannot scope properties")


async def assert_property_in_scope(current_user: Dict[str, Any], property_id: str | ObjectId) -> ObjectId:
    """Verify a specific property_id belongs to the owner or is assigned to the manager."""
    prop_oid = property_id if isinstance(property_id, ObjectId) else to_object_id(str(property_id), "property_id")
    db = get_database()
    prop = await db.properties.find_one({"_id": prop_oid})
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")

    role = current_user.get("role")
    if role == "owner":
        if prop.get("owner_id") != current_user["_id"]:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Property not owned by user")
        return prop_oid

    if role == "manager":
        assigned = [
            p if isinstance(p, ObjectId) else ObjectId(str(p))
            for p in (current_user.get("assigned_property_ids") or [])
            if ObjectId.is_valid(str(p))
        ]
        if prop_oid not in assigned:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to this building",
            )
        return prop_oid

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


def public_user(user: Dict[str, Any]) -> Dict[str, Any]:
    """Serialize user document safely without password_hash."""
    data = serialize_doc(user, exclude=["password_hash"])
    if data and user.get("role") == "manager":
        data["permissions"] = get_effective_permissions(user)
    return data
