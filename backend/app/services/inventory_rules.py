from decimal import Decimal


def is_low_stock(quantity: Decimal, reorder_level: Decimal) -> bool:
    if quantity < 0 or reorder_level < 0:
        raise ValueError("Quantity and reorder level cannot be negative.")
    return quantity <= reorder_level
