from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, Query, Response

from app.core.database import get_database
from app.core.dependencies import (
    get_scoped_property_ids,
    require_manager_permission,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc
from app.services.report_service import (
    build_financial_excel,
    build_financial_pdf,
    compute_pnl_data,
)

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/pnl")
async def get_pnl_report(
    property_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_view_reports")),
):
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    pnl = await compute_pnl_data(prop_oids)
    return success_response(data=pnl, message="P&L report generated")


@router.get("/export/pdf")
async def export_pdf_report(
    property_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_view_reports")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    pnl = await compute_pnl_data(prop_oids)

    scope_label = "All Scoped Buildings"
    if property_id and prop_oids:
        p = await db.properties.find_one({"_id": prop_oids[0]})
        if p:
            scope_label = p["name"]

    pdf_bytes = build_financial_pdf(pnl, scope_label)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="stayease_financial_report.pdf"'},
    )


@router.get("/export/excel")
async def export_excel_report(
    property_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_view_reports")),
):
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    pnl = await compute_pnl_data(prop_oids)

    props = await db.properties.find({"_id": {"$in": prop_oids}}).to_list(length=200)
    prop_map = {str(p["_id"]): p["name"] for p in props}

    payments_raw = await db.payments.find({"property_id": {"$in": prop_oids}}).sort("created_at", -1).to_list(length=5000)
    stu_ids = list({p["student_id"] for p in payments_raw})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=1000) if stu_ids else []
    stu_map = {str(s["_id"]): s["name"] for s in students}

    payments = []
    for p in payments_raw:
        item = serialize_doc(p)
        item["property_name"] = prop_map.get(item["property_id"], "")
        item["student_name"] = stu_map.get(item["student_id"], "")
        payments.append(item)

    expenses_raw = await db.expenses.find({"property_id": {"$in": prop_oids}}).sort("date", -1).to_list(length=5000)
    expenses = []
    for e in expenses_raw:
        item = serialize_doc(e)
        item["property_name"] = prop_map.get(item["property_id"], "")
        expenses.append(item)

    xlsx_bytes = build_financial_excel(pnl, payments, expenses)
    return Response(
        content=xlsx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="stayease_financial_report.xlsx"'},
    )
