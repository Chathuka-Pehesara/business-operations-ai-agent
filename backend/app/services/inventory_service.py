from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.exceptions import BusinessRuleError, NotFoundError
from app.models.audit import AuditLog
from app.models.inventory import InventoryItem, MovementType, StockMovement
from app.models.user import User


def list_inventory(
    db: Session,
    sku: str | None = None,
    name: str | None = None,
    category: str | None = None,
    low_stock_only: bool = False,
) -> list[InventoryItem]:
    stmt = select(InventoryItem).where(InventoryItem.is_active.is_(True))
    if sku:
        stmt = stmt.where(InventoryItem.sku.ilike(f"%{sku}%"))
    if name:
        stmt = stmt.where(InventoryItem.name.ilike(f"%{name}%"))
    if category:
        stmt = stmt.where(InventoryItem.category == category)

    items = list(db.scalars(stmt).all())
    if low_stock_only:
        return [item for item in items if item.is_low_stock]
    return items


def adjust_stock(
    db: Session,
    item_id: int,
    actor: User,
    delta_quantity: Decimal,
    reason: str,
    movement_type: MovementType = MovementType.ADJUSTMENT,
) -> InventoryItem:
    if not reason or not reason.strip():
        raise BusinessRuleError("Stock adjustment requires a reason")
    if delta_quantity == Decimal("0"):
        raise BusinessRuleError("Adjustment delta cannot be zero")

    item = db.get(InventoryItem, item_id)
    if not item or not item.is_active:
        raise NotFoundError("Inventory item not found")

    new_qty = item.quantity + delta_quantity
    if new_qty < Decimal("0"):
        raise BusinessRuleError("Inventory quantity cannot become negative")

    item.quantity = new_qty

    movement = StockMovement(
        item_id=item.id,
        actor_user_id=actor.id,
        movement_type=movement_type,
        delta_quantity=delta_quantity,
        resulting_quantity=new_qty,
        reason=reason.strip(),
    )
    audit = AuditLog(
        actor_user_id=actor.id,
        action="INVENTORY_STOCK_ADJUSTED",
        entity_type="InventoryItem",
        entity_id=str(item.id),
        details={
            "sku": item.sku,
            "delta_quantity": str(delta_quantity),
            "resulting_quantity": str(new_qty),
            "reason": reason.strip(),
        },
    )
    db.add_all([movement, audit])
    db.commit()
    db.refresh(item)
    return item