from calendar import monthrange
from datetime import date, datetime, timezone
from typing import Dict, List
from bson import ObjectId

from app.core.database import get_database


async def refresh_overdue_invoices() -> int:
    """Mark pending or partial invoices past due_date as overdue."""
    db = get_database()
    today_iso = date.today().isoformat()
    res = await db.rent_invoices.update_many(
        {
            "status": {"$in": ["pending", "partial"]},
            "due_date": {"$lt": today_iso},
        },
        {"$set": {"status": "overdue"}},
    )
    return res.modified_count


async def generate_invoices_for_properties(
    property_ids: List[ObjectId],
    month: int,
    year: int,
    due_day: int = 5,
) -> Dict[str, int]:
    """Generate monthly rent invoices for active tenancies in given properties."""
    db = get_database()
    if not property_ids:
        return {"created": 0, "skipped": 0}

    last_day = monthrange(year, month)[1]
    safe_day = min(max(1, due_day), last_day)
    due_date = date(year, month, safe_day).isoformat()

    tenancies = await db.tenancies.find(
        {"property_id": {"$in": property_ids}, "status": "active"}
    ).to_list(length=2000)

    created = 0
    skipped = 0
    now = datetime.now(timezone.utc)

    for t in tenancies:
        existing = await db.rent_invoices.find_one(
            {"tenancy_id": t["_id"], "month": month, "year": year}
        )
        if existing:
            skipped += 1
            continue

        initial_status = "overdue" if due_date < date.today().isoformat() else "pending"
        await db.rent_invoices.insert_one(
            {
                "tenancy_id": t["_id"],
                "student_id": t["student_id"],
                "property_id": t["property_id"],
                "month": month,
                "year": year,
                "amount": float(t["monthly_rent"]),
                "due_date": due_date,
                "status": initial_status,
                "paid_amount": 0.0,
                "created_at": now,
            }
        )
        created += 1

    return {"created": created, "skipped": skipped}
