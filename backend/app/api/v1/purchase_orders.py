from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db, require_roles
from app.core.exceptions import NotFoundError
from app.models.purchase_order import PurchaseOrder
from app.models.user import User, UserRole
from app.schemas.purchase_order import POCreateRequest, PODecisionRequest, POResponse
from app.services.po_service import create_po_draft, decide_po, submit_po_for_approval

router = APIRouter(prefix="/purchase-orders", tags=["purchase-orders"])


@router.get("", response_model=list[POResponse])
def list_purchase_orders(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[PurchaseOrder]:
    return list(db.scalars(select(PurchaseOrder).order_by(PurchaseOrder.id.desc())).all())


@router.get("/{po_id}", response_model=POResponse)
def get_purchase_order(
    po_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> PurchaseOrder:
    po = db.get(PurchaseOrder, po_id)
    if not po:
        raise NotFoundError("Purchase order not found")
    return po


@router.post("/drafts", response_model=POResponse, status_code=201)
def create_draft(
    payload: POCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER, UserRole.STAFF)),
) -> PurchaseOrder:
    return create_po_draft(
        db=db,
        creator=current_user,
        supplier_id=payload.supplier_id,
        currency=payload.currency,
        lines=[line.model_dump() for line in payload.lines],
    )


@router.post("/{po_id}/submit", response_model=POResponse)
def submit_draft(
    po_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER, UserRole.STAFF)),
) -> PurchaseOrder:
    return submit_po_for_approval(db=db, po_id=po_id, actor=current_user)


@router.post("/{po_id}/decision", response_model=POResponse)
def decide_purchase_order(
    po_id: int,
    payload: PODecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OPS_MANAGER)),
) -> PurchaseOrder:
    return decide_po(
        db=db,
        po_id=po_id,
        reviewer=current_user,
        approve=payload.approve,
        expected_version=payload.expected_version,
        reason=payload.reason,
    )