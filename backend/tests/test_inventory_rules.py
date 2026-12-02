from decimal import Decimal

import pytest

from app.services.inventory_rules import is_low_stock


def test_at_reorder_level_is_low_stock():
    assert is_low_stock(Decimal("25"), Decimal("25"))

def test_above_reorder_level_is_not_low_stock():
    assert not is_low_stock(Decimal("26"), Decimal("25"))

def test_negative_quantity_rejected():
    with pytest.raises(ValueError):
        is_low_stock(Decimal("-1"), Decimal("10"))
