import io
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    payload = res.json()
    assert payload["success"] is True
    return payload["data"]["access_token"]


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_auth_guards(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["data"]["db_connection"] == "connected"

    # Unauthenticated blocked
    assert client.get("/api/v1/properties").status_code == 401
    # Bad login blocked
    assert client.post("/api/v1/auth/login", json={"email": "owner@stayease.com", "password": "wrong"}).status_code == 401


def test_role_and_building_scope_isolation(client):
    owner_tok = login(client, "owner@stayease.com", "ChangeMe@123")
    mgr1_tok = login(client, "manager1@stayease.com", "Manager@123")
    mgr2_tok = login(client, "manager2@stayease.com", "Manager@123")
    stu1_tok = login(client, "student1@stayease.com", "Student@123")
    stu6_tok = login(client, "student6@stayease.com", "Student@123")

    # Owner sees all properties (at least 2)
    owner_props = client.get("/api/v1/properties", headers=auth_headers(owner_tok)).json()["data"]
    assert len(owner_props) >= 2

    # Manager 1 sees only Lavender Residency; Manager 2 sees only Orchid Heights
    m1_props = client.get("/api/v1/properties", headers=auth_headers(mgr1_tok)).json()["data"]
    m2_props = client.get("/api/v1/properties", headers=auth_headers(mgr2_tok)).json()["data"]
    assert len(m1_props) == 1
    assert len(m2_props) == 1
    assert m1_props[0]["id"] != m2_props[0]["id"]

    # Manager 1 attempting to read/create in Manager 2's building gets 403
    m2_prop_id = m2_props[0]["id"]
    assert client.get(f"/api/v1/rooms?property_id={m2_prop_id}", headers=auth_headers(mgr1_tok)).status_code == 403
    assert client.post(
        "/api/v1/notices",
        headers=auth_headers(mgr1_tok),
        json={"property_id": m2_prop_id, "title": "Hack", "body": "Cross building", "priority": "normal"},
    ).status_code == 403

    # Student cannot access owner or manager endpoints
    assert client.get("/api/v1/properties", headers=auth_headers(stu1_tok)).status_code == 403
    assert client.get("/api/v1/dashboard/owner", headers=auth_headers(stu1_tok)).status_code == 403
    assert client.get("/api/v1/audit-logs", headers=auth_headers(mgr1_tok)).status_code == 403

    # Student 1 sees only own invoices and payments, cannot download Student 6's receipt
    stu6_payments = client.get("/api/v1/payments", headers=auth_headers(stu6_tok)).json()["data"]
    assert len(stu6_payments) >= 1
    stu6_pay_id = stu6_payments[0]["id"]
    assert client.get(f"/api/v1/payments/{stu6_pay_id}/receipt", headers=auth_headers(stu1_tok)).status_code == 403


def test_end_to_end_flows_and_exports(client):
    owner_tok = login(client, "owner@stayease.com", "ChangeMe@123")
    mgr1_tok = login(client, "manager1@stayease.com", "Manager@123")
    stu1_tok = login(client, "student1@stayease.com", "Student@123")

    # Dashboards load
    assert client.get("/api/v1/dashboard/owner", headers=auth_headers(owner_tok)).status_code == 200
    assert client.get("/api/v1/dashboard/manager", headers=auth_headers(mgr1_tok)).status_code == 200
    stu_dash = client.get("/api/v1/dashboard/student", headers=auth_headers(stu1_tok))
    assert stu_dash.status_code == 200
    assert stu_dash.json()["data"]["property"] is not None

    # Student online UPI payment on a pending invoice (if student5 has pending invoice)
    stu5_tok = login(client, "student5@stayease.com", "Student@123")
    stu5_invs = client.get("/api/v1/invoices", headers=auth_headers(stu5_tok)).json()["data"]
    pending = [i for i in stu5_invs if i["status"] != "paid"]
    if pending:
        inv = pending[0]
        order_res = client.post(
            "/api/v1/payments/online/create-order",
            headers=auth_headers(stu5_tok),
            json={"invoice_id": inv["id"], "amount": inv["balance_due"]},
        )
        assert order_res.status_code == 200
        od = order_res.json()["data"]
        ver_res = client.post(
            "/api/v1/payments/online/verify",
            headers=auth_headers(stu5_tok),
            json={
                "invoice_id": inv["id"],
                "order_id": od["order_id"],
                "payment_id": od["test_payment_id"],
                "signature": od["test_signature"],
                "amount": od["amount"],
            },
        )
        assert ver_res.status_code == 201
        pay_id = ver_res.json()["data"]["id"]
        rcpt = client.get(f"/api/v1/payments/{pay_id}/receipt", headers=auth_headers(stu5_tok))
        assert rcpt.status_code == 200
        assert rcpt.content.startswith(b"%PDF")

    # Student document upload + download
    up = client.post(
        "/api/v1/documents/upload",
        headers=auth_headers(stu1_tok),
        data={"doc_type": "id_proof"},
        files={"file": ("id_card.pdf", io.BytesIO(b"%PDF-1.4 sample"), "application/pdf")},
    )
    assert up.status_code == 201
    file_url = up.json()["data"]["file_url"].replace("/api/v1", "")
    dl = client.get(f"/api/v1{file_url}", headers=auth_headers(stu1_tok))
    assert dl.status_code == 200

    # Owner financial exports (PDF + Excel)
    pdf_exp = client.get("/api/v1/reports/export/pdf", headers=auth_headers(owner_tok))
    assert pdf_exp.status_code == 200
    assert pdf_exp.content.startswith(b"%PDF")

    xlsx_exp = client.get("/api/v1/reports/export/excel", headers=auth_headers(owner_tok))
    assert xlsx_exp.status_code == 200
    assert xlsx_exp.content.startswith(b"PK")

    # Audit logs populated
    logs = client.get("/api/v1/audit-logs", headers=auth_headers(owner_tok))
    assert logs.status_code == 200
    assert len(logs.json()["data"]) >= 1
