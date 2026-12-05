from datetime import datetime
from decimal import Decimal
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db, require_roles
from app.core.exceptions import ConflictError, NotFoundError
from app.db.base import utc_now
from app.models.audit import AuditLog
from app.models.supplier import Supplier, SupplierOffer
from app.models.user import User, UserRole
from app.services.supplier_service import compare_offers_for_sku

router = APIRouter(prefix="/suppliers", tags=["suppliers"])


class SupplierCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    contact_email: EmailStr


class SupplierResponse(BaseModel):
    id: int
    name: str
    contact_email: str
    is_active: bool

    model_config = {"from_attributes": True}


class OfferCreate(BaseModel):
    item_sku: str = Field(min_length=1, max_length=64)
    unit_price: Decimal = Field(gt=0)
    currency: str = Field(default="USD", min_length=3, max_length=8)
    unit: str = Field(default="kg", min_length=1, max_length=24)
    min_order_qty: Decimal = Field(default=Decimal("1.000"), gt=0)
    lead_time_days: int = Field(ge=0)


class OfferResponse(BaseModel):
    id: int
    supplier_id: int
    item_sku: str
    unit_price: Decimal
    currency: str
    unit: str
    min_order_qty: Decimal
    lead_time_days: int
    last_updated_at: datetime
    is_active: bool

    model_config = {"from_attributes": True}


class OfferComparisonItem(BaseModel):
    offer_id: int
    supplier_id: int
    item_sku: str
    unit_price: Decimal
    currency: str
    unit: str
    min_order_qty: Decimal
    meets_moq: bool
    lead_time_days: int
    estimated_total: Decimal
    last_updated_at: datetime


@router.get("", response_model=list[SupplierResponse])
def list_suppliers(
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Supplier]:
    stmt = select(Supplier).where(Supplier.is_active.is_(True))
    if q:
        stmt = stmt.where(Supplier.name.ilike(f"%{q}%"))
    return list(db.scalars(stmt).all())


@router.post("", response_model=SupplierResponse, status_code=201)
def create_supplier(
    payload: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER)),
) -> Supplier:
    existing = db.scalar(select(Supplier).where(Supplier.name == payload.name))
    if existing:
        raise ConflictError(f"Supplier '{payload.name}' already exists")

    supplier = Supplier(**payload.model_dump())
    db.add(supplier)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="SUPPLIER_CREATED",
            entity_type="Supplier",
            entity_id=str(supplier.id),
            details={"name": supplier.name},
        )
    )
    db.commit()
    db.refresh(supplier)
    return supplier


@router.post("/{supplier_id}/offers", response_model=OfferResponse, status_code=201)
def create_supplier_offer(
    supplier_id: int,
    payload: OfferCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER)),
) -> SupplierOffer:
    supplier = db.get(Supplier, supplier_id)
    if not supplier or not supplier.is_active:
        raise NotFoundError("Supplier not found")

    offer = SupplierOffer(
        supplier_id=supplier.id,
        item_sku=payload.item_sku,
        unit_price=payload.unit_price,
        currency=payload.currency,
        unit=payload.unit,
        min_order_qty=payload.min_order_qty,
        lead_time_days=payload.lead_time_days,
        last_updated_at=utc_now(),
    )
    db.add(offer)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="SUPPLIER_OFFER_CREATED",
            entity_type="SupplierOffer",
            entity_id=str(offer.id),
            details={"supplier_id": supplier.id, "item_sku": offer.item_sku},
        )
    )
    db.commit()
    db.refresh(offer)
    return offer


@router.get("/offers/compare", response_model=list[OfferComparisonItem])
def compare_offers(
    sku: str = Query(min_length=1),
    quantity: Decimal = Query(gt=0),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[dict]:
    return compare_offers_for_sku(db, item_sku=sku, order_qty=quantity)