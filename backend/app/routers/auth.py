from typing import Any, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from jose import JWTError, jwt

from app.core.config import get_settings
from app.core.database import get_database
from app.core.dependencies import get_current_user, public_user
from app.core.responses import success_response
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
)
from app.core.serializers import to_object_id
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RefreshRequest,
)
from app.services.audit_service import log_audit

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login")
async def login(payload: LoginRequest):
    db = get_database()
    user = await db.users.find_one({"email": payload.email.lower().strip()})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact your PG administrator.",
        )

    uid = str(user["_id"])
    role = user["role"]
    access_token = create_access_token(subject=uid, role=role)
    refresh_token = create_refresh_token(subject=uid, role=role)

    await log_audit(user["_id"], "login", "user", uid, {"role": role})
    return success_response(
        data={
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "user": public_user(user),
        },
        message="Login successful",
    )


@router.post("/refresh")
async def refresh_token(payload: RefreshRequest):
    settings = get_settings()
    try:
        decoded = jwt.decode(
            payload.refresh_token,
            settings.jwt_refresh_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        if decoded.get("type") != "refresh":
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type")
        user_id = decoded.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    db = get_database()
    user = await db.users.find_one({"_id": to_object_id(user_id, "user_id")})
    if not user or not user.get("is_active", True):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User unavailable")

    new_access = create_access_token(subject=str(user["_id"]), role=user["role"])
    new_refresh = create_refresh_token(subject=str(user["_id"]), role=user["role"])
    return success_response(
        data={
            "access_token": new_access,
            "refresh_token": new_refresh,
            "token_type": "bearer",
            "user": public_user(user),
        },
        message="Token refreshed",
    )


@router.get("/me")
async def get_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    return success_response(data=public_user(current_user), message="Current user profile")


@router.patch("/me")
async def update_my_profile(
    payload: ProfileUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """Allow users (especially students) to update allowed profile fields only."""
    db = get_database()
    updates: Dict[str, Any] = {}
    if payload.phone is not None:
        updates["phone"] = payload.phone.strip()
    if payload.photo_url is not None:
        updates["photo_url"] = payload.photo_url.strip()
    if payload.emergency_contact is not None:
        updates["emergency_contact"] = payload.emergency_contact

    if not updates:
        return success_response(data=public_user(current_user), message="No changes supplied")

    await db.users.update_one({"_id": current_user["_id"]}, {"$set": updates})
    updated = await db.users.find_one({"_id": current_user["_id"]})
    await log_audit(current_user["_id"], "update_profile", "user", current_user["_id"], updates)
    return success_response(data=public_user(updated), message="Profile updated")


@router.post("/change-password")
async def change_password(
    payload: ChangePasswordRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if not verify_password(payload.current_password, current_user.get("password_hash", "")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    db = get_database()
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"password_hash": hash_password(payload.new_password)}},
    )
    await log_audit(current_user["_id"], "change_password", "user", current_user["_id"], {})
    return success_response(message="Password changed successfully")
