from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.dependencies import (
    assert_property_in_scope,
    get_scoped_property_ids,
    require_roles,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc, to_object_id
from app.schemas.expenses import ExpenseCreate, ExpenseUpdate
from app.services.audit_service import log_audit

router = APIRouter(prefix="/expenses", tags=["Expenses"])


@router.get("")
async def list_expenses(
    property_id: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    if not prop_oids:
        return success_response(data=[], message="Expenses fetched")

    query: Dict[str, Any] = {"property_id": {"$in": prop_oids}}
    if category:
        query["category"] = category
    if from_date or to_date:
        df: Dict[str, Any] = {}
        if from_date:
            df["$gte"] = from_date
        if to_date:
            df["$lte"] = to_date
        query["date"] = df

    expenses = await db.expenses.find(query).sort("date", -1).to_list(length=2000)
    props = await db.properties.find({"_id": {"$in": prop_oids}}).to_list(length=200)
    prop_map = {str(p["_id"]): p["name"] for p in props}

    result = []
    for e in expenses:
        item = serialize_doc(e)
        item["property_name"] = prop_map.get(item["property_id"], "")
        result.append(item)

    return success_response(data=result, message="Expenses fetched")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_expense(
    payload: ExpenseCreate,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    prop_oid = await assert_property_in_scope(current_user, payload.property_id)
    db = get_database()
    doc = {
        "property_id": prop_oid,
        "category": payload.category,
        "amount": float(payload.amount),
        "date": payload.date,
        "description": payload.description.strip(),
        "recorded_by": current_user["_id"],
    }
    res = await db.expenses.insert_one(doc)
    created = await db.expenses.find_one({"_id": res.inserted_id})
    await log_audit(
        current_user["_id"],
        "create",
        "expense",
        res.inserted_id,
        {"category": payload.category, "amount": payload.amount},
    )
    return success_response(data=serialize_doc(created), message="Expense recorded")


@router.patch("/{expense_id}")
async def update_expense(
    expense_id: str,
    payload: ExpenseUpdate,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    e_oid = to_object_id(expense_id, "expense_id")
    exp = await db.expenses.find_one({"_id": e_oid})
    if not exp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")

    await assert_property_in_scope(current_user, exp["property_id"])
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if updates:
        await db.expenses.update_one({"_id": e_oid}, {"$set": updates})
        await log_audit(current_user["_id"], "update", "expense", e_oid, updates)

    updated = await db.expenses.find_one({"_id": e_oid})
    return success_response(data=serialize_doc(updated), message="Expense updated")


@router.delete("/{expense_id}")
async def delete_expense(
    expense_id: str,
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    e_oid = to_object_id(expense_id, "expense_id")
    exp = await db.expenses.find_one({"_id": e_oid})
    if not exp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")

    await assert_property_in_scope(current_user, exp["property_id"])
    await db.expenses.delete_one({"_id": e_oid})
    await log_audit(current_user["_id"], "delete", "expense", e_oid, {})
    return success_response(message="Expense deleted")
