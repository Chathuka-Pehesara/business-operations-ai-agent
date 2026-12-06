from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field
from app.models.inventory import MovementType


class InventoryCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=80)
    unit: str = Field(default="kg", min_length=1, max_length=24)
    quantity: Decimal = Field(default=Decimal("0.000"), ge=0)
    reorder_level: Decimal = Field(default=Decimal("0.000"), ge=0)


class InventoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    unit: str | None = Field(default=None, min_length=1, max_length=24)
    reorder_level: Decimal | None = Field(default=None, ge=0)


class StockAdjustRequest(BaseModel):
    delta_quantity: Decimal
    reason: str = Field(min_length=1)
    movement_type: MovementType = MovementType.ADJUSTMENT


class InventoryResponse(BaseModel):
    id: int
    sku: str
    name: str
    category: str
    unit: str
    quantity: Decimal
    reorder_level: Decimal
    is_low_stock: bool
    is_active: bool

    model_config = {"from_attributes": True}


class StockMovementResponse(BaseModel):
    id: int
    item_id: int
    actor_user_id: int
    movement_type: MovementType
    delta_quantity: Decimal
    resulting_quantity: Decimal
    reason: str
    created_at: datetime

    model_config = {"from_attributes": True}