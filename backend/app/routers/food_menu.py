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
from app.schemas.operations import FoodMenuUpsert
from app.services.audit_service import log_audit

router = APIRouter(prefix="/food-menu", tags=["Food Menu"])


@router.get("")
async def list_food_menus(
    property_id: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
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
            return success_response(data=[], message="Food menus fetched")
        query["property_id"] = prop_oid
    else:
        prop_oids = await get_scoped_property_ids(current_user, property_id)
        if not prop_oids:
            return success_response(data=[], message="Food menus fetched")
        query["property_id"] = {"$in": prop_oids}

    if from_date or to_date:
        df: Dict[str, Any] = {}
        if from_date:
            df["$gte"] = from_date
        if to_date:
            df["$lte"] = to_date
        query["date"] = df

    menus = await db.food_menus.find(query).sort("date", 1).to_list(length=500)
    prop_ids = list({m["property_id"] for m in menus})
    props = await db.properties.find({"_id": {"$in": prop_ids}}).to_list(length=200) if prop_ids else []
    prop_map = {str(p["_id"]): p["name"] for p in props}

    result = []
    for m in menus:
        item = serialize_doc(m)
        item["property_name"] = prop_map.get(item["property_id"], "")
        result.append(item)

    return success_response(data=result, message="Food menus fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def upsert_food_menu(
    payload: FoodMenuUpsert,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_food")),
):
    prop_oid = await assert_property_in_scope(current_user, payload.property_id)
    db = get_database()

    doc = {
        "property_id": prop_oid,
        "date": payload.date,
        "breakfast": payload.breakfast.strip(),
        "lunch": payload.lunch.strip(),
        "dinner": payload.dinner.strip(),
        "is_special": payload.is_special,
        "notes": (payload.notes or "").strip(),
    }
    await db.food_menus.update_one(
        {"property_id": prop_oid, "date": payload.date},
        {"$set": doc},
        upsert=True,
    )
    saved = await db.food_menus.find_one({"property_id": prop_oid, "date": payload.date})
    await log_audit(current_user["_id"], "upsert", "food_menu", saved["_id"], {"date": payload.date})
    return success_response(data=serialize_doc(saved), message="Food menu saved")


@router.delete("/{menu_id}")
async def delete_food_menu(
    menu_id: str,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_food")),
):
    db = get_database()
    menu_oid = to_object_id(menu_id, "menu_id")
    menu = await db.food_menus.find_one({"_id": menu_oid})
    if not menu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food menu not found")
    await assert_property_in_scope(current_user, menu["property_id"])
    await db.food_menus.delete_one({"_id": menu_oid})
    await log_audit(current_user["_id"], "delete", "food_menu", menu_oid, {})
    return success_response(message="Food menu deleted")
