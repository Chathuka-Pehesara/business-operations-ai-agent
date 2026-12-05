# backend/app/schemas/purchase_order.py
from decimal import Decimal
from pydantic import BaseModel, Field
from app.models.purchase_order import POStatus


class POLineCreate(BaseModel):
    item_sku: str
    description: str
    quantity: Decimal = Field(gt=0)
    unit_price: Decimal = Field(ge=0)


class POCreateRequest(BaseModel):
    supplier_id: int
    currency: str = "USD"
    lines: list[POLineCreate] = Field(min_length=1)


class PODecisionRequest(BaseModel):
    approve: bool
    expected_version: int = Field(ge=1)
    reason: str | None = None


class POLineResponse(BaseModel):
    id: int
    item_sku: str
    description: str
    quantity: Decimal
    unit_price: Decimal
    line_total: Decimal

    model_config = {"from_attributes": True}


class POResponse(BaseModel):
    id: int
    supplier_id: int
    created_by_id: int
    reviewed_by_id: int | None
    status: POStatus
    version: int
    reviewed_version: int | None
    currency: str
    total_amount: Decimal
    decision_reason: str | None
    items: list[POLineResponse]

    model_config = {"from_attributes": True}