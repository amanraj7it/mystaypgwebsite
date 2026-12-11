from collections import defaultdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Query

from app.core.database import get_database
from app.core.dependencies import get_scoped_property_ids, require_roles
from app.core.responses import success_response
from app.core.serializers import serialize_doc
from app.services.invoice_service import refresh_overdue_invoices
from app.services.report_service import compute_pnl_data

router = APIRouter(prefix="/dashboard", tags=["Dashboards"])


@router.get("/student")
async def student_dashboard(current_user: Dict[str, Any] = Depends(require_roles("student"))):
    await refresh_overdue_invoices()
    db = get_database()
    stu_id = current_user["_id"]

    tenancy = await db.tenancies.find_one({"student_id": stu_id, "status": "active"})
    prop_doc = None
    room_doc = None
    if tenancy:
        prop_doc = await db.properties.find_one({"_id": tenancy["property_id"]})
        room_doc = await db.rooms.find_one({"_id": tenancy["room_id"]})
    elif current_user.get("assigned_property_ids"):
        prop_doc = await db.properties.find_one({"_id": current_user["assigned_property_ids"][0]})

    invoices = await db.rent_invoices.find({"student_id": stu_id}).sort([("year", -1), ("month", -1)]).to_list(length=50)
    upcoming_invoice = next(
        (i for i in invoices if i.get("status") in ("pending", "partial", "overdue")),
        invoices[0] if invoices else None,
    )

    open_complaints = await db.complaints.count_documents(
        {"student_id": stu_id, "status": {"$in": ["pending", "in_progress"]}}
    )
    recent_notices = []
    emergency_contacts: Dict[str, Any] = {"owner": None, "wardens": []}

    if prop_doc:
        notices_raw = await db.notices.find({"property_id": prop_doc["_id"]}).sort("created_at", -1).limit(5).to_list(length=5)
        recent_notices = [serialize_doc(n) for n in notices_raw]

        owner = await db.users.find_one({"_id": prop_doc["owner_id"]}, {"name": 1, "phone": 1, "email": 1})
        if owner:
            emergency_contacts["owner"] = {
                "name": owner.get("name"),
                "phone": owner.get("phone"),
                "email": owner.get("email"),
            }
        wardens = await db.users.find(
            {"role": "manager", "assigned_property_ids": prop_doc["_id"], "is_active": True},
            {"name": 1, "phone": 1, "email": 1},
        ).to_list(length=20)
        emergency_contacts["wardens"] = [
            {"name": w.get("name"), "phone": w.get("phone"), "email": w.get("email")}
            for w in wardens
        ]

    return success_response(
        data={
            "tenancy": serialize_doc(tenancy),
            "property": serialize_doc(prop_doc),
            "room": serialize_doc(room_doc),
            "upcoming_invoice": serialize_doc(upcoming_invoice),
            "open_complaints": open_complaints,
            "recent_notices": recent_notices,
            "emergency_contacts": emergency_contacts,
        },
        message="Student dashboard loaded",
    )


@router.get("/manager")
async def manager_dashboard(
    property_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_roles("manager", "owner")),
):
    await refresh_overdue_invoices()
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)
    if not prop_oids:
        return success_response(
            data={
                "total_students": 0,
                "total_rooms": 0,
                "occupied_beds": 0,
                "vacant_beds": 0,
                "occupancy_rate": 0.0,
                "pending_rent_total": 0.0,
                "overdue_invoices": 0,
                "open_complaints": 0,
                "pending_leaves": 0,
                "open_maintenance": 0,
            },
            message="Manager dashboard loaded",
        )

    rooms = await db.rooms.find({"property_id": {"$in": prop_oids}, "is_active": True}).to_list(length=2000)
    total_beds = sum(len(r.get("beds", [])) for r in rooms)
    occupied_beds = sum(1 for r in rooms for b in r.get("beds", []) if b.get("status") == "occupied")
    vacant_beds = max(0, total_beds - occupied_beds)

    active_students = await db.tenancies.count_documents({"property_id": {"$in": prop_oids}, "status": "active"})
    unpaid = await db.rent_invoices.find(
        {"property_id": {"$in": prop_oids}, "status": {"$in": ["pending", "partial", "overdue"]}}
    ).to_list(length=5000)
    pending_rent = round(sum(max(0.0, float(i["amount"]) - float(i.get("paid_amount", 0.0))) for i in unpaid), 2)
    overdue_count = sum(1 for i in unpaid if i.get("status") == "overdue")

    open_complaints = await db.complaints.count_documents(
        {"property_id": {"$in": prop_oids}, "status": {"$in": ["pending", "in_progress"]}}
    )
    pending_leaves = await db.leave_requests.count_documents(
        {"property_id": {"$in": prop_oids}, "status": "pending"}
    )
    open_maintenance = await db.maintenance_tasks.count_documents(
        {"property_id": {"$in": prop_oids}, "status": {"$in": ["open", "in_progress"]}}
    )

    return success_response(
        data={
            "total_students": active_students,
            "total_rooms": len(rooms),
            "occupied_beds": occupied_beds,
            "vacant_beds": vacant_beds,
            "occupancy_rate": round((occupied_beds / total_beds) * 100, 1) if total_beds else 0.0,
            "pending_rent_total": pending_rent,
            "overdue_invoices": overdue_count,
            "open_complaints": open_complaints,
            "pending_leaves": pending_leaves,
            "open_maintenance": open_maintenance,
        },
        message="Manager dashboard loaded",
    )


@router.get("/owner")
async def owner_dashboard(
    property_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    await refresh_overdue_invoices()
    db = get_database()
    prop_oids = await get_scoped_property_ids(current_user, property_id)

    props = await db.properties.find({"_id": {"$in": prop_oids}, "is_active": True}).to_list(length=200)
    rooms = await db.rooms.find({"property_id": {"$in": prop_oids}, "is_active": True}).to_list(length=5000)

    total_beds = sum(len(r.get("beds", [])) for r in rooms)
    occupied_beds = sum(1 for r in rooms for b in r.get("beds", []) if b.get("status") == "occupied")
    vacant_beds = max(0, total_beds - occupied_beds)

    active_students = await db.tenancies.count_documents({"property_id": {"$in": prop_oids}, "status": "active"})
    open_complaints = await db.complaints.count_documents(
        {"property_id": {"$in": prop_oids}, "status": {"$in": ["pending", "in_progress"]}}
    )

    # Current month revenue
    now = datetime.now(timezone.utc)
    month_start = datetime(now.year, now.month, 1, tzinfo=timezone.utc)
    month_payments = await db.payments.find(
        {"property_id": {"$in": prop_oids}, "status": "success", "created_at": {"$gte": month_start}}
    ).to_list(length=5000)
    monthly_revenue = round(sum(float(p.get("amount", 0.0)) for p in month_payments), 2)

    # Occupancy per building
    rooms_by_prop: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for r in rooms:
        rooms_by_prop[str(r["property_id"])].append(r)

    occupancy_by_building = []
    for p in props:
        pid = str(p["_id"])
        p_rooms = rooms_by_prop[pid]
        p_total = sum(len(r.get("beds", [])) for r in p_rooms)
        p_occ = sum(1 for r in p_rooms for b in r.get("beds", []) if b.get("status") == "occupied")
        occupancy_by_building.append(
            {
                "property_id": pid,
                "name": p["name"],
                "occupied": p_occ,
                "vacant": max(0, p_total - p_occ),
                "total": p_total,
                "rate": round((p_occ / p_total) * 100, 1) if p_total else 0.0,
            }
        )

    pnl = await compute_pnl_data(prop_oids)

    return success_response(
        data={
            "total_buildings": len(props),
            "total_students": active_students,
            "total_beds": total_beds,
            "occupied_beds": occupied_beds,
            "vacant_beds": vacant_beds,
            "occupancy_rate": round((occupied_beds / total_beds) * 100, 1) if total_beds else 0.0,
            "monthly_revenue": monthly_revenue,
            "open_complaints": open_complaints,
            "occupancy_by_building": occupancy_by_building,
            "pnl": pnl,
        },
        message="Owner dashboard loaded",
    )
