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
    stmt = select(InventoryItem).where(InventoryItem.is_active.is_(True)).order_by(InventoryItem.id.asc())
    if sku:
        stmt = stmt.where(InventoryItem.sku.ilike(f"%{sku}%"))
    if name:
        stmt = stmt.where(InventoryItem.name.ilike(f"%{name}%"))
    if category:
        stmt = stmt.where(InventoryItem.category.ilike(f"%{category}%"))

    items = list(db.scalars(stmt).all())
    if low_stock_only:
        return [item for item in items if item.is_low_stock]
    return items


def get_inventory_item(db: Session, item_id: int) -> InventoryItem:
    item = db.get(InventoryItem, item_id)
    if not item or not item.is_active:
        raise NotFoundError("Inventory item not found")
    return item


def update_inventory_item(
    db: Session,
    item_id: int,
    actor: User,
    name: str | None = None,
    category: str | None = None,
    unit: str | None = None,
    reorder_level: Decimal | None = None,
) -> InventoryItem:
    item = get_inventory_item(db, item_id)
    changes: dict[str, str] = {}

    if name is not None:
        cleaned_name = name.strip()
        if not cleaned_name:
            raise BusinessRuleError("Item name cannot be empty")
        item.name = cleaned_name
        changes["name"] = cleaned_name

    if category is not None:
        cleaned_cat = category.strip()
        if not cleaned_cat:
            raise BusinessRuleError("Item category cannot be empty")
        item.category = cleaned_cat
        changes["category"] = cleaned_cat

    if unit is not None:
        cleaned_unit = unit.strip()
        if not cleaned_unit:
            raise BusinessRuleError("Item unit cannot be empty")
        item.unit = cleaned_unit
        changes["unit"] = cleaned_unit

    if reorder_level is not None:
        if reorder_level < Decimal("0"):
            raise BusinessRuleError("Reorder level cannot be negative")
        item.reorder_level = reorder_level
        changes["reorder_level"] = str(reorder_level)

    if changes:
        db.add(
            AuditLog(
                actor_user_id=actor.id,
                action="INVENTORY_ITEM_UPDATED",
                entity_type="InventoryItem",
                entity_id=str(item.id),
                details={"sku": item.sku, "changes": changes},
            )
        )
        db.commit()
        db.refresh(item)
    return item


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

    item = get_inventory_item(db, item_id)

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
            "movement_type": movement_type.value,
            "delta_quantity": str(delta_quantity),
            "resulting_quantity": str(new_qty),
            "reason": reason.strip(),
        },
    )
    db.add_all([movement, audit])
    db.commit()
    db.refresh(item)
    return item


def list_stock_movements(db: Session, item_id: int) -> list[StockMovement]:
    get_inventory_item(db, item_id)
    stmt = (
        select(StockMovement)
        .where(StockMovement.item_id == item_id)
        .order_by(StockMovement.id.desc())
    )
    return list(db.scalars(stmt).all())