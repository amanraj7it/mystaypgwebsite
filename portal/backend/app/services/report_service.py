import io
from collections import defaultdict
from datetime import datetime
from typing import Any, Dict, List
from bson import ObjectId
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

from app.core.database import get_database


async def compute_pnl_data(property_ids: List[ObjectId]) -> Dict[str, Any]:
    """Compute monthly P&L, property-wise P&L, and category expense breakdown."""
    db = get_database()
    if not property_ids:
        return {
            "summary": {"total_revenue": 0.0, "total_expenses": 0.0, "net_profit": 0.0},
            "monthly": [],
            "by_property": [],
            "expense_by_category": [],
        }

    props = await db.properties.find({"_id": {"$in": property_ids}}).to_list(length=200)
    prop_map = {str(p["_id"]): p["name"] for p in props}

    payments = await db.payments.find(
        {"property_id": {"$in": property_ids}, "status": "success"}
    ).to_list(length=10000)
    expenses = await db.expenses.find({"property_id": {"$in": property_ids}}).to_list(length=10000)

    monthly_rev: Dict[str, float] = defaultdict(float)
    monthly_exp: Dict[str, float] = defaultdict(float)
    prop_rev: Dict[str, float] = defaultdict(float)
    prop_exp: Dict[str, float] = defaultdict(float)
    cat_exp: Dict[str, float] = defaultdict(float)

    for p in payments:
        amt = float(p.get("amount", 0.0))
        dt = p.get("created_at")
        ym = dt.strftime("%Y-%m") if isinstance(dt, datetime) else str(dt)[:7]
        monthly_rev[ym] += amt
        prop_rev[str(p["property_id"])] += amt

    for e in expenses:
        amt = float(e.get("amount", 0.0))
        ym = str(e.get("date", ""))[:7] or "Unknown"
        monthly_exp[ym] += amt
        prop_exp[str(e["property_id"])] += amt
        cat_exp[e.get("category", "other")] += amt

    all_months = sorted(set(monthly_rev.keys()) | set(monthly_exp.keys()))
    monthly_rows = []
    for m in all_months:
        rev = round(monthly_rev[m], 2)
        exp = round(monthly_exp[m], 2)
        monthly_rows.append(
            {
                "month": m,
                "revenue": rev,
                "expenses": exp,
                "profit": round(rev - exp, 2),
            }
        )

    by_property = []
    for pid_str, pname in prop_map.items():
        rev = round(prop_rev[pid_str], 2)
        exp = round(prop_exp[pid_str], 2)
        by_property.append(
            {
                "property_id": pid_str,
                "property_name": pname,
                "revenue": rev,
                "expenses": exp,
                "profit": round(rev - exp, 2),
            }
        )

    total_rev = round(sum(prop_rev.values()), 2)
    total_exp = round(sum(prop_exp.values()), 2)

    expense_by_category = [
        {"category": k, "amount": round(v, 2)}
        for k, v in sorted(cat_exp.items(), key=lambda kv: kv[1], reverse=True)
    ]

    return {
        "summary": {
            "total_revenue": total_rev,
            "total_expenses": total_exp,
            "net_profit": round(total_rev - total_exp, 2),
        },
        "monthly": monthly_rows,
        "by_property": by_property,
        "expense_by_category": expense_by_category,
    }


def build_financial_pdf(pnl: Dict[str, Any], scope_label: str) -> bytes:
    """Build StayEase-branded PDF report for revenue, expenses, and P&L."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4

    brand_dark = colors.HexColor("#49225B")
    brand_mid = colors.HexColor("#6E3482")
    brand_tint = colors.HexColor("#F5EBFA")
    brand_border = colors.HexColor("#E7DBEF")

    c.setFillColor(brand_dark)
    c.rect(0, height - 32 * mm, width, 32 * mm, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 18)
    c.drawString(20 * mm, height - 16 * mm, "StayEase Financial & P&L Report")
    c.setFont("Helvetica", 10)
    c.drawString(20 * mm, height - 23 * mm, f"Scope: {scope_label}")
    c.drawRightString(width - 20 * mm, height - 23 * mm, f"Generated: {datetime.now().strftime('%d %b %Y')}")

    summary = pnl["summary"]
    y = height - 46 * mm
    c.setFillColor(brand_tint)
    c.setStrokeColor(brand_border)
    c.roundRect(20 * mm, y - 22 * mm, width - 40 * mm, 22 * mm, 3 * mm, fill=1, stroke=1)
    c.setFillColor(brand_dark)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(25 * mm, y - 9 * mm, f"Total Revenue: INR {summary['total_revenue']:,.2f}")
    c.drawString(82 * mm, y - 9 * mm, f"Total Expenses: INR {summary['total_expenses']:,.2f}")
    c.drawString(140 * mm, y - 9 * mm, f"Net P&L: INR {summary['net_profit']:,.2f}")

    # Monthly P&L table
    y = y - 34 * mm
    c.setFillColor(brand_mid)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(20 * mm, y, "Monthly Profit & Loss")
    y -= 8 * mm

    c.setFillColor(brand_dark)
    c.setFont("Helvetica-Bold", 9.5)
    c.drawString(22 * mm, y, "Month")
    c.drawRightString(95 * mm, y, "Revenue (INR)")
    c.drawRightString(140 * mm, y, "Expenses (INR)")
    c.drawRightString(width - 22 * mm, y, "Net Profit (INR)")
    y -= 4 * mm
    c.setStrokeColor(brand_border)
    c.line(20 * mm, y, width - 20 * mm, y)
    y -= 6 * mm

    c.setFont("Helvetica", 9.5)
    for row in pnl["monthly"][:24]:
        if y < 35 * mm:
            c.showPage()
            y = height - 25 * mm
        c.setFillColor(brand_dark)
        c.drawString(22 * mm, y, row["month"])
        c.drawRightString(95 * mm, y, f"{row['revenue']:,.2f}")
        c.drawRightString(140 * mm, y, f"{row['expenses']:,.2f}")
        c.drawRightString(width - 22 * mm, y, f"{row['profit']:,.2f}")
        y -= 7 * mm

    # Property Breakdown
    y -= 6 * mm
    if y < 55 * mm:
        c.showPage()
        y = height - 25 * mm
    c.setFillColor(brand_mid)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(20 * mm, y, "Building-wise Breakdown")
    y -= 8 * mm

    c.setFillColor(brand_dark)
    c.setFont("Helvetica-Bold", 9.5)
    c.drawString(22 * mm, y, "Building")
    c.drawRightString(115 * mm, y, "Revenue")
    c.drawRightString(150 * mm, y, "Expenses")
    c.drawRightString(width - 22 * mm, y, "Net P&L")
    y -= 7 * mm
    c.setFont("Helvetica", 9.5)
    for row in pnl["by_property"]:
        c.drawString(22 * mm, y, row["property_name"][:32])
        c.drawRightString(115 * mm, y, f"{row['revenue']:,.2f}")
        c.drawRightString(150 * mm, y, f"{row['expenses']:,.2f}")
        c.drawRightString(width - 22 * mm, y, f"{row['profit']:,.2f}")
        y -= 7 * mm

    c.showPage()
    c.save()
    return buf.getvalue()


def build_financial_excel(
    pnl: Dict[str, Any],
    payments: List[Dict[str, Any]],
    expenses: List[Dict[str, Any]],
) -> bytes:
    """Build multi-sheet StayEase Excel workbook (P&L, Payments, Expenses)."""
    wb = Workbook()
    header_fill = PatternFill(start_color="49225B", end_color="49225B", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    def style_header(ws, cols: int):
        for col in range(1, cols + 1):
            cell = ws.cell(row=1, column=col)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="left")

    # Sheet 1: Monthly P&L
    ws_pnl = wb.active
    ws_pnl.title = "Monthly PnL"
    ws_pnl.append(["Month", "Revenue (INR)", "Expenses (INR)", "Net Profit (INR)"])
    style_header(ws_pnl, 4)
    for row in pnl["monthly"]:
        ws_pnl.append([row["month"], row["revenue"], row["expenses"], row["profit"]])
    ws_pnl.append([])
    ws_pnl.append([
        "TOTAL",
        pnl["summary"]["total_revenue"],
        pnl["summary"]["total_expenses"],
        pnl["summary"]["net_profit"],
    ])

    # Sheet 2: Building P&L
    ws_prop = wb.create_sheet("By Building")
    ws_prop.append(["Building", "Revenue (INR)", "Expenses (INR)", "Net Profit (INR)"])
    style_header(ws_prop, 4)
    for row in pnl["by_property"]:
        ws_prop.append([row["property_name"], row["revenue"], row["expenses"], row["profit"]])

    # Sheet 3: Payments
    ws_pay = wb.create_sheet("Payments")
    ws_pay.append(["Receipt #", "Building", "Student", "Amount (INR)", "Method", "Reference", "Date"])
    style_header(ws_pay, 7)
    for p in payments:
        ws_pay.append([
            p.get("receipt_number", ""),
            p.get("property_name", ""),
            p.get("student_name", ""),
            p.get("amount", 0),
            p.get("method", ""),
            p.get("transaction_ref", ""),
            str(p.get("created_at", ""))[:19],
        ])

    # Sheet 4: Expenses
    ws_exp = wb.create_sheet("Expenses")
    ws_exp.append(["Date", "Building", "Category", "Amount (INR)", "Description"])
    style_header(ws_exp, 5)
    for e in expenses:
        ws_exp.append([
            e.get("date", ""),
            e.get("property_name", ""),
            e.get("category", ""),
            e.get("amount", 0),
            e.get("description", ""),
        ])

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()
