import hashlib
import hmac
import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status

from app.core.config import get_settings
from app.core.database import get_database
from app.core.dependencies import (
    assert_property_in_scope,
    get_current_user,
    get_scoped_property_ids,
    require_manager_permission,
    require_roles,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc, to_object_id
from app.schemas.payments import (
    OfflinePaymentRequest,
    OnlineOrderCreateRequest,
    OnlinePaymentVerifyRequest,
)
from app.services.audit_service import log_audit
from app.services.receipt_service import build_receipt_pdf, generate_receipt_number

router = APIRouter(prefix="/payments", tags=["Payments"])


async def _apply_payment_to_invoice(
    invoice: Dict[str, Any],
    amount: float,
    method: str,
    transaction_ref: str,
    recorded_by,
) -> Dict[str, Any]:
    db = get_database()
    prop = await db.properties.find_one({"_id": invoice["property_id"]})
    prop_name = prop["name"] if prop else "PG"

    now = datetime.now(timezone.utc)
    receipt_number = await generate_receipt_number(invoice["property_id"], prop_name, now)

    pay_doc = {
        "invoice_id": invoice["_id"],
        "student_id": invoice["student_id"],
        "property_id": invoice["property_id"],
        "amount": float(amount),
        "method": method,
        "status": "success",
        "transaction_ref": transaction_ref,
        "receipt_number": receipt_number,
        "recorded_by": recorded_by,
        "created_at": now,
    }
    res = await db.payments.insert_one(pay_doc)

    new_paid = round(float(invoice.get("paid_amount", 0.0)) + float(amount), 2)
    new_status = "paid" if new_paid >= float(invoice["amount"]) else "partial"
    await db.rent_invoices.update_one(
        {"_id": invoice["_id"]},
        {"$set": {"paid_amount": new_paid, "status": new_status}},
    )

    created = await db.payments.find_one({"_id": res.inserted_id})
    return created


@router.get("")
async def list_payments(
    property_id: Optional[str] = Query(default=None),
    method: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_database()
    query: Dict[str, Any] = {}
    if current_user.get("role") == "student":
        query["student_id"] = current_user["_id"]
    else:
        prop_oids = await get_scoped_property_ids(current_user, property_id)
        if not prop_oids:
            return success_response(data=[], message="Payments fetched")
        query["property_id"] = {"$in": prop_oids}

    if method:
        query["method"] = method
    if from_date or to_date:
        date_filter: Dict[str, Any] = {}
        if from_date:
            date_filter["$gte"] = datetime.fromisoformat(f"{from_date}T00:00:00+00:00")
        if to_date:
            date_filter["$lte"] = datetime.fromisoformat(f"{to_date}T23:59:59+00:00")
        query["created_at"] = date_filter

    payments = await db.payments.find(query).sort("created_at", -1).to_list(length=2000)

    stu_ids = list({p["student_id"] for p in payments})
    prop_ids = list({p["property_id"] for p in payments})
    inv_ids = list({p["invoice_id"] for p in payments})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=1000) if stu_ids else []
    props = await db.properties.find({"_id": {"$in": prop_ids}}).to_list(length=200) if prop_ids else []
    invs = await db.rent_invoices.find({"_id": {"$in": inv_ids}}).to_list(length=2000) if inv_ids else []

    stu_map = {str(s["_id"]): s for s in students}
    prop_map = {str(p["_id"]): p for p in props}
    inv_map = {str(i["_id"]): i for i in invs}

    result = []
    for p in payments:
        item = serialize_doc(p)
        stu = stu_map.get(item["student_id"], {})
        pr = prop_map.get(item["property_id"], {})
        inv = inv_map.get(item["invoice_id"], {})
        item["student_name"] = stu.get("name", "")
        item["property_name"] = pr.get("name", "")
        item["billing_period"] = f"{inv.get('month', 0):02d}/{inv.get('year', 0)}" if inv else ""
        result.append(item)

    return success_response(data=result, message="Payments fetched")


@router.post("/offline", status_code=status.HTTP_201_CREATED)
async def record_offline_payment(
    payload: OfflinePaymentRequest,
    current_user: Dict[str, Any] = Depends(require_manager_permission("can_record_payments")),
):
    db = get_database()
    inv_oid = to_object_id(payload.invoice_id, "invoice_id")
    invoice = await db.rent_invoices.find_one({"_id": inv_oid})
    if not invoice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")

    await assert_property_in_scope(current_user, invoice["property_id"])
    remaining = round(float(invoice["amount"]) - float(invoice.get("paid_amount", 0.0)), 2)
    if remaining <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invoice is already fully paid")
    if payload.amount > remaining + 0.01:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Payment exceeds remaining balance ({remaining})",
        )

    tx_ref = payload.transaction_ref or f"OFF-{uuid.uuid4().hex[:8].upper()}"
    created = await _apply_payment_to_invoice(
        invoice=invoice,
        amount=payload.amount,
        method=payload.method,
        transaction_ref=tx_ref,
        recorded_by=current_user["_id"],
    )
    await log_audit(
        current_user["_id"],
        "offline_payment",
        "payment",
        created["_id"],
        {"invoice_id": str(inv_oid), "amount": payload.amount, "method": payload.method},
    )
    return success_response(data=serialize_doc(created), message="Offline payment recorded")


@router.post("/online/create-order")
async def create_online_order(
    payload: OnlineOrderCreateRequest,
    current_user: Dict[str, Any] = Depends(require_roles("student")),
):
    db = get_database()
    settings = get_settings()
    inv_oid = to_object_id(payload.invoice_id, "invoice_id")
    invoice = await db.rent_invoices.find_one({"_id": inv_oid})
    if not invoice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")
    if invoice["student_id"] != current_user["_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot pay another student's invoice")

    remaining = round(float(invoice["amount"]) - float(invoice.get("paid_amount", 0.0)), 2)
    if remaining <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invoice is already paid")

    pay_amount = round(float(payload.amount or remaining), 2)
    if pay_amount > remaining + 0.01:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Amount exceeds balance due")

    is_sandbox_placeholder = (
        settings.payment_gateway_mode == "test"
        and settings.razorpay_key_id.startswith("rzp_test_placeholder")
    )

    if is_sandbox_placeholder:
        order_id = f"order_test_{uuid.uuid4().hex[:12]}"
        simulated_payment_id = f"pay_test_{uuid.uuid4().hex[:12]}"
        sig = hmac.new(
            settings.razorpay_key_secret.encode("utf-8"),
            f"{order_id}|{simulated_payment_id}".encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        return success_response(
            data={
                "mode": "sandbox_test",
                "key_id": settings.razorpay_key_id,
                "order_id": order_id,
                "amount": pay_amount,
                "amount_paise": int(round(pay_amount * 100)),
                "currency": "INR",
                "invoice_id": str(inv_oid),
                "test_payment_id": simulated_payment_id,
                "test_signature": sig,
            },
            message="Test-mode UPI payment order created",
        )

    import razorpay

    client = razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
    order = client.order.create(
        {
            "amount": int(round(pay_amount * 100)),
            "currency": "INR",
            "receipt": f"inv_{str(inv_oid)[:16]}",
            "notes": {"invoice_id": str(inv_oid), "student_id": str(current_user["_id"])},
        }
    )
    return success_response(
        data={
            "mode": "razorpay",
            "key_id": settings.razorpay_key_id,
            "order_id": order["id"],
            "amount": pay_amount,
            "amount_paise": order["amount"],
            "currency": "INR",
            "invoice_id": str(inv_oid),
        },
        message="Razorpay order created",
    )


@router.post("/online/verify", status_code=status.HTTP_201_CREATED)
async def verify_online_payment(
    payload: OnlinePaymentVerifyRequest,
    current_user: Dict[str, Any] = Depends(require_roles("student")),
):
    db = get_database()
    settings = get_settings()
    inv_oid = to_object_id(payload.invoice_id, "invoice_id")
    invoice = await db.rent_invoices.find_one({"_id": inv_oid})
    if not invoice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")
    if invoice["student_id"] != current_user["_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot pay another student's invoice")

    expected = hmac.new(
        settings.razorpay_key_secret.encode("utf-8"),
        f"{payload.order_id}|{payload.payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected, payload.signature):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment signature verification failed")

    # Idempotency check
    existing = await db.payments.find_one({"transaction_ref": payload.payment_id})
    if existing:
        return success_response(data=serialize_doc(existing), message="Payment already verified")

    remaining = round(float(invoice["amount"]) - float(invoice.get("paid_amount", 0.0)), 2)
    if remaining <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invoice already paid")

    created = await _apply_payment_to_invoice(
        invoice=invoice,
        amount=min(payload.amount, remaining),
        method="upi_online",
        transaction_ref=payload.payment_id,
        recorded_by=current_user["_id"],
    )
    await log_audit(
        current_user["_id"],
        "online_payment",
        "payment",
        created["_id"],
        {"invoice_id": str(inv_oid), "amount": created["amount"], "order_id": payload.order_id},
    )
    return success_response(data=serialize_doc(created), message="UPI payment verified and receipt issued")


@router.post("/webhook/razorpay")
async def razorpay_webhook(request: Request):
    settings = get_settings()
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    expected = hmac.new(
        settings.razorpay_webhook_secret.encode("utf-8"),
        body,
        hashlib.sha256,
    ).hexdigest()
    if not signature or not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid webhook signature")

    event = json.loads(body.decode("utf-8"))
    if event.get("event") == "payment.captured":
        entity = event.get("payload", {}).get("payment", {}).get("entity", {})
        pay_id = entity.get("id")
        notes = entity.get("notes") or {}
        invoice_id = notes.get("invoice_id")
        amount = float(entity.get("amount", 0)) / 100.0
        if pay_id and invoice_id:
            db = get_database()
            if not await db.payments.find_one({"transaction_ref": pay_id}):
                invoice = await db.rent_invoices.find_one({"_id": to_object_id(invoice_id, "invoice_id")})
                if invoice and invoice.get("status") != "paid":
                    await _apply_payment_to_invoice(
                        invoice=invoice,
                        amount=amount,
                        method="upi_online",
                        transaction_ref=pay_id,
                        recorded_by=invoice["student_id"],
                    )

    return success_response(message="Webhook processed")


@router.get("/{payment_id}/receipt")
async def download_receipt_pdf(
    payment_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_database()
    pay_oid = to_object_id(payment_id, "payment_id")
    payment = await db.payments.find_one({"_id": pay_oid})
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")

    if current_user.get("role") == "student":
        if payment["student_id"] != current_user["_id"]:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot download another student's receipt")
    else:
        await assert_property_in_scope(current_user, payment["property_id"])

    invoice = await db.rent_invoices.find_one({"_id": payment["invoice_id"]}) or {}
    student = await db.users.find_one({"_id": payment["student_id"]}) or {}
    prop = await db.properties.find_one({"_id": payment["property_id"]}) or {}

    pdf_bytes = build_receipt_pdf(payment, invoice, student, prop)
    filename = f"{payment.get('receipt_number', 'receipt')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
