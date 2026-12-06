from decimal import Decimal
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db, require_roles
from app.core.exceptions import ConflictError, NotFoundError
from app.models.audit import AuditLog
from app.models.inventory import InventoryItem
from app.models.user import User, UserRole
from app.schemas.inventory import (
    InventoryCreate,
    InventoryResponse,
    InventoryUpdate,
    StockAdjustRequest,
    StockMovementResponse,
)
from app.services.inventory_service import (
    adjust_stock,
    get_inventory_item,
    list_inventory,
    list_stock_movements,
    update_inventory_item,
)

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("", response_model=list[InventoryResponse])
def get_inventory(
    sku: str | None = Query(default=None),
    name: str | None = Query(default=None),
    category: str | None = Query(default=None),
    low_stock_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[InventoryItem]:
    return list_inventory(db, sku=sku, name=name, category=category, low_stock_only=low_stock_only)


@router.get("/{item_id}", response_model=InventoryResponse)
def read_inventory_item(
    item_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> InventoryItem:
    return get_inventory_item(db, item_id=item_id)


@router.post("", response_model=InventoryResponse, status_code=201)
def create_inventory_item(
    payload: InventoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER)),
) -> InventoryItem:
    existing = db.scalar(select(InventoryItem).where(InventoryItem.sku == payload.sku))
    if existing:
        raise ConflictError(f"Inventory item with SKU '{payload.sku}' already exists")

    item = InventoryItem(**payload.model_dump())
    db.add(item)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="INVENTORY_ITEM_CREATED",
            entity_type="InventoryItem",
            entity_id=str(item.id),
            details={"sku": item.sku, "name": item.name},
        )
    )
    db.commit()
    db.refresh(item)
    return item


@router.patch("/{item_id}", response_model=InventoryResponse)
def patch_inventory_item(
    item_id: int,
    payload: InventoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER)),
) -> InventoryItem:
    return update_inventory_item(
        db=db,
        item_id=item_id,
        actor=current_user,
        name=payload.name,
        category=payload.category,
        unit=payload.unit,
        reorder_level=payload.reorder_level,
    )


@router.patch("/{item_id}/deactivate", response_model=InventoryResponse)
def deactivate_inventory_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER)),
) -> InventoryItem:
    item = db.get(InventoryItem, item_id)
    if not item:
        raise NotFoundError("Inventory item not found")

    item.is_active = False
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="INVENTORY_ITEM_DEACTIVATED",
            entity_type="InventoryItem",
            entity_id=str(item.id),
            details={"sku": item.sku},
        )
    )
    db.commit()
    db.refresh(item)
    return item


@router.post("/{item_id}/adjust", response_model=InventoryResponse)
def adjust_inventory_stock(
    item_id: int,
    payload: StockAdjustRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER, UserRole.STAFF)),
) -> InventoryItem:
    return adjust_stock(
        db=db,
        item_id=item_id,
        actor=current_user,
        delta_quantity=Decimal(str(payload.delta_quantity)),
        reason=payload.reason,
        movement_type=payload.movement_type,
    )


@router.get("/{item_id}/movements", response_model=list[StockMovementResponse])
def get_item_movements(
    item_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[StockMovementResponse]:
    return list_stock_movements(db=db, item_id=item_id)