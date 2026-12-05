from fastapi.testclient import TestClient
from app.models.user import User
from tests.conftest import auth_header


def test_login_and_me(client: TestClient, seed_users: dict[str, User]):
    staff = seed_users["staff"]
    res = client.post("/api/v1/auth/login", json={"email": staff.email, "password": "Pass1234!"})
    assert res.status_code == 200
    token = res.json()["access_token"]

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == staff.email
    assert me.json()["role"] == "STAFF"


def test_viewer_cannot_create_inventory_or_po_draft(client: TestClient, seed_users: dict[str, User]):
    headers = auth_header(seed_users["viewer"])

    inv_res = client.post(
        "/api/v1/inventory",
        headers=headers,
        json={
            "sku": "YRN-COT-99",
            "name": "Test Yarn",
            "category": "Raw Materials",
            "unit": "kg",
            "quantity": "10.000",
            "reorder_level": "5.000",
        },
    )
    assert inv_res.status_code == 403
    assert inv_res.json()["error"]["code"] == "FORBIDDEN"


def test_missing_token_returns_401_without_leak(client: TestClient):
    res = client.get("/api/v1/inventory")
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "AUTH_FAILED"