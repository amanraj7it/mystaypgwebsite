from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, Query

from app.core.database import get_database
from app.core.dependencies import (
    get_current_user,
    get_scoped_property_ids,
    require_manager_permission,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc
from app.schemas.invoices import GenerateInvoicesRequest
from app.services.audit_service import log_audit
from app.services.invoice_service import (
    generate_invoices_for_properties,
    refresh_overdue_invoices,
)

router = APIRouter(prefix="/invoices", tags=["Invoices"])


@router.get("")
async def list_invoices(
    property_id: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2020, le=2100),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await refresh_overdue_invoices()
    db = get_database()
    role = current_user.get("role")

    query: Dict[str, Any] = {}
    if role == "student":
        query["student_id"] = current_user["_id"]
    else:
        prop_oids = await get_scoped_property_ids(current_user, property_id)
        if not prop_oids:
            return success_response(data=[], message="Invoices fetched")
        query["property_id"] = {"$in": prop_oids}

    if status_filter:
        query["status"] = status_filter
    if month:
        query["month"] = month
    if year:
        query["year"] = year

    invoices = await db.rent_invoices.find(query).sort([("year", -1), ("month", -1), ("created_at", -1)]).to_list(length=2000)

    stu_ids = list({i["student_id"] for i in invoices})
    prop_ids = list({i["property_id"] for i in invoices})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=1000) if stu_ids else []
    props = await db.properties.find({"_id": {"$in": prop_ids}}).to_list(length=200) if prop_ids else []

    stu_map = {str(s["_id"]): s for s in students}
    prop_map = {str(p["_id"]): p for p in props}

    result = []
    for inv in invoices:
        item = serialize_doc(inv)
        stu = stu_map.get(item["student_id"], {})
        pr = prop_map.get(item["property_id"], {})
        item["student_name"] = stu.get("name", "")
        item["student_email"] = stu.get("email", "")
        item["property_name"] = pr.get("name", "")
        item["balance_due"] = round(max(0.0, float(inv["amount"]) - float(inv.get("paid_amount", 0.0))), 2)
        result.append(item)

    return success_response(data=result, message="Invoices fetched")


@router.post("/generate")
async def generate_monthly_invoices(
    payload: GenerateInvoicesRequest,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_manage_rent")),
):
    prop_oids = await get_scoped_property_ids(current_user, payload.property_id)
    summary = await generate_invoices_for_properties(
        prop_oids,
        month=payload.month,
        year=payload.year,
        due_day=payload.due_day,
    )
    await log_audit(
        current_user["_id"],
        "generate_invoices",
        "rent_invoice",
        payload.property_id or "all",
        {"month": payload.month, "year": payload.year, **summary},
    )
    return success_response(
        data=summary,
        message=f"Generated {summary['created']} invoices ({summary['skipped']} skipped)",
    )
