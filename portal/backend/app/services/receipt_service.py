import io
import re
from datetime import datetime, timezone
from typing import Any, Dict
from bson import ObjectId
from pymongo import ReturnDocument
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

from app.core.database import get_database


async def generate_receipt_number(property_id: ObjectId, property_name: str, when: datetime | None = None) -> str:
    """Generate unique receipt number formatted as RCPT-{PROP}-{yyyyMM}-{seq}."""
    db = get_database()
    dt = when or datetime.now(timezone.utc)
    ym = dt.strftime("%Y%m")
    cleaned = re.sub(r"[^A-Za-z0-9]", "", property_name or "PG").upper()
    prop_code = (cleaned[:4] or "PG").ljust(2, "X")
    counter_key = f"{str(property_id)}_{ym}"
    counter = await db.counters.find_one_and_update(
        {"_id": counter_key},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    seq = int(counter["seq"])
    return f"RCPT-{prop_code}-{ym}-{seq:04d}"


def build_receipt_pdf(
    payment: Dict[str, Any],
    invoice: Dict[str, Any],
    student: Dict[str, Any],
    prop: Dict[str, Any],
) -> bytes:
    """Render a branded StayEase PDF payment receipt."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4

    brand_dark = colors.HexColor("#49225B")
    brand_mid = colors.HexColor("#6E3482")
    brand_tint = colors.HexColor("#F5EBFA")
    brand_border = colors.HexColor("#E7DBEF")

    # Header banner
    c.setFillColor(brand_dark)
    c.rect(0, height - 36 * mm, width, 36 * mm, fill=1, stroke=0)

    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(20 * mm, height - 18 * mm, "StayEase")
    c.setFont("Helvetica", 10)
    c.drawString(20 * mm, height - 25 * mm, "Official PG Rent Payment Receipt")

    c.setFont("Helvetica-Bold", 11)
    c.drawRightString(width - 20 * mm, height - 18 * mm, payment.get("receipt_number", ""))
    created_at = payment.get("created_at")
    date_str = (
        created_at.strftime("%d %b %Y, %I:%M %p")
        if hasattr(created_at, "strftime")
        else str(created_at)[:19]
    )
    c.setFont("Helvetica", 9)
    c.drawRightString(width - 20 * mm, height - 25 * mm, f"Issued: {date_str}")

    # Summary box
    y = height - 52 * mm
    c.setFillColor(brand_tint)
    c.setStrokeColor(brand_border)
    c.roundRect(20 * mm, y - 28 * mm, width - 40 * mm, 28 * mm, 4 * mm, fill=1, stroke=1)

    c.setFillColor(brand_dark)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(26 * mm, y - 9 * mm, f"Property: {prop.get('name', 'PG Building')}")
    c.setFont("Helvetica", 9.5)
    c.drawString(26 * mm, y - 16 * mm, f"Address: {prop.get('address', '')}, {prop.get('city', '')}")
    c.drawString(26 * mm, y - 22 * mm, f"Contact: {prop.get('contact_number', '')}")

    # Details table
    y = y - 42 * mm
    c.setFillColor(brand_mid)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(20 * mm, y, "Transaction Details")
    y -= 8 * mm

    rows = [
        ("Student Name", student.get("name", "")),
        ("Student Email", student.get("email", "")),
        ("Student Phone", student.get("phone", "")),
        ("Billing Period", f"{invoice.get('month'):02d}/{invoice.get('year')}"),
        ("Invoice Total", f"INR {invoice.get('amount', 0):,.2f}"),
        ("Amount Paid (This Receipt)", f"INR {payment.get('amount', 0):,.2f}"),
        ("Payment Method", str(payment.get("method", "")).replace("_", " ").upper()),
        ("Transaction Reference", payment.get("transaction_ref") or "N/A"),
        ("Payment Status", str(payment.get("status", "success")).upper()),
    ]

    for idx, (label, val) in enumerate(rows):
        row_y = y - idx * 9 * mm
        if idx % 2 == 0:
            c.setFillColor(brand_tint)
            c.rect(20 * mm, row_y - 2.5 * mm, width - 40 * mm, 8 * mm, fill=1, stroke=0)
        c.setFillColor(brand_dark)
        c.setFont("Helvetica-Bold", 9.5)
        c.drawString(24 * mm, row_y, label)
        c.setFont("Helvetica", 9.5)
        c.drawRightString(width - 24 * mm, row_y, str(val))

    # Footer
    c.setStrokeColor(brand_border)
    c.line(20 * mm, 28 * mm, width - 20 * mm, 28 * mm)
    c.setFillColor(brand_mid)
    c.setFont("Helvetica", 8.5)
    c.drawString(20 * mm, 20 * mm, "This is a system-generated receipt from StayEase PG Management System.")
    c.drawRightString(width - 20 * mm, 20 * mm, "Authorized Digital Receipt")

    c.showPage()
    c.save()
    return buf.getvalue()
