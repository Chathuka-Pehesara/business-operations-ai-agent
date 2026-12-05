from decimal import Decimal
import pytest
from sqlalchemy.orm import Session
from app.core.exceptions import BusinessRuleError
from app.models.inventory import InventoryItem
from app.services.inventory_service import adjust_stock, list_inventory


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