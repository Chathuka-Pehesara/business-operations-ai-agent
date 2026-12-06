from decimal import Decimal
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.core.exceptions import BusinessRuleError
from app.models.inventory import InventoryItem
from app.services.inventory_service import adjust_stock, list_inventory, list_stock_movements
from tests.conftest import auth_header


def test_low_stock_calculation_and_non_negative_guard(db_session: Session, seed_users):
    staff = seed_users["staff"]
    yarn = InventoryItem(
        sku="YRN-COT-01",
        name="Cotton Yarn",
        category="Raw Materials",
        unit="kg",
        quantity=Decimal("10.000"),
        reorder_level=Decimal("15.000"),
    )
    db_session.add(yarn)
    db_session.commit()
    db_session.refresh(yarn)

    low_items = list_inventory(db_session, low_stock_only=True)
    assert len(low_items) == 1
    assert low_items[0].sku == "YRN-COT-01"

    with pytest.raises(BusinessRuleError, match="cannot become negative"):
        adjust_stock(
            db=db_session,
            item_id=yarn.id,
            actor=staff,
            delta_quantity=Decimal("-20.000"),
            reason="Excessive issue attempt",
        )

    updated = adjust_stock(
        db=db_session,
        item_id=yarn.id,
        actor=staff,
        delta_quantity=Decimal("-5.000"),
        reason="Production sample",
    )
    assert updated.quantity == Decimal("5.000")

    movements = list_stock_movements(db_session, item_id=yarn.id)
    assert len(movements) == 1
    assert movements[0].reason == "Production sample"
    assert movements[0].resulting_quantity == Decimal("5.000")


def test_inventory_crud_and_movements_api(client: TestClient, seed_users):
    manager_headers = auth_header(seed_users["manager"])
    staff_headers = auth_header(seed_users["staff"])

    created = client.post(
        "/api/v1/inventory",
        headers=manager_headers,
        json={
            "sku": "THR-BLK-10",
            "name": "Black Thread",
            "category": "Trims",
            "unit": "pcs",
            "quantity": "25.000",
            "reorder_level": "10.000",
        },
    )
    assert created.status_code == 201
    item_id = created.json()["id"]

    patched = client.patch(
        f"/api/v1/inventory/{item_id}",
        headers=manager_headers,
        json={"reorder_level": "30.000"},
    )
    assert patched.status_code == 200
    assert patched.json()["is_low_stock"] is True

    adjusted = client.post(
        f"/api/v1/inventory/{item_id}/adjust",
        headers=staff_headers,
        json={
            "delta_quantity": "-5.000",
            "movement_type": "ISSUE",
            "reason": "Sewing line allocation",
        },
    )
    assert adjusted.status_code == 200
    assert adjusted.json()["quantity"] == "20.000"

    history = client.get(f"/api/v1/inventory/{item_id}/movements", headers=staff_headers)
    assert history.status_code == 200
    assert len(history.json()) == 1
    assert history.json()[0]["reason"] == "Sewing line allocation"