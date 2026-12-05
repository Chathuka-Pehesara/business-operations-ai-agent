from decimal import Decimal
from sqlalchemy.orm import Session
from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError, PermissionDeniedError
from app.db.base import utc_now
from app.models.audit import AuditLog
from app.models.purchase_order import POStatus, PurchaseOrder, PurchaseOrderItem
from app.models.user import User, UserRole


def create_po_draft(
    db: Session,
    creator: User,
    supplier_id: int,
    currency: str,
    lines: list[dict],
) -> PurchaseOrder:
    if not lines:
        raise BusinessRuleError("Purchase order must contain at least one line item")

    po = PurchaseOrder(
        supplier_id=supplier_id,
        created_by_id=creator.id,
        status=POStatus.DRAFT,
        version=1,
        currency=currency,
        total_amount=Decimal("0.00"),
    )

    running_total = Decimal("0.00")
    for line in lines:
        qty = Decimal(str(line["quantity"]))
        price = Decimal(str(line["unit_price"]))
        if qty <= Decimal("0") or price < Decimal("0"):
            raise BusinessRuleError("Invalid line quantity or unit price")
        line_total = (qty * price).quantize(Decimal("0.01"))
        running_total += line_total
        po.items.append(
            PurchaseOrderItem(
                item_sku=line["item_sku"],
                description=line["description"],
                quantity=qty,
                unit_price=price,
                line_total=line_total,
            )
        )

    po.total_amount = running_total.quantize(Decimal("0.01"))
    db.add(po)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=creator.id,
            action="PO_DRAFT_CREATED",
            entity_type="PurchaseOrder",
            entity_id=str(po.id),
            details={"version": po.version, "total_amount": str(po.total_amount)},
        )
    )
    db.commit()
    db.refresh(po)
    return po


def submit_po_for_approval(db: Session, po_id: int, actor: User) -> PurchaseOrder:
    po = db.get(PurchaseOrder, po_id)
    if not po:
        raise NotFoundError("Purchase order not found")
    if po.status != POStatus.DRAFT:
        raise ConflictError("Only DRAFT purchase orders can be submitted for approval")

    po.status = POStatus.PENDING_APPROVAL
    db.add(
        AuditLog(
            actor_user_id=actor.id,
            action="PO_SUBMITTED",
            entity_type="PurchaseOrder",
            entity_id=str(po.id),
            details={"version": po.version},
        )
    )
    db.commit()
    db.refresh(po)
    return po


def decide_po(
    db: Session,
    po_id: int,
    reviewer: User,
    approve: bool,
    expected_version: int,
    reason: str | None = None,
) -> PurchaseOrder:
    if reviewer.role not in {UserRole.OPS_MANAGER, UserRole.ADMIN}:
        raise PermissionDeniedError("Only managers or admins can decide purchase orders")

    po = db.get(PurchaseOrder, po_id)
    if not po:
        raise NotFoundError("Purchase order not found")

    if po.created_by_id == reviewer.id:
        raise PermissionDeniedError("Cannot approve or reject your own purchase order")

    if po.status != POStatus.PENDING_APPROVAL:
        raise ConflictError("Purchase order is not awaiting approval")

    if po.version != expected_version:
        raise ConflictError("Purchase order version has changed since review")

    po.reviewed_by_id = reviewer.id
    po.reviewed_version = expected_version
    po.decided_at = utc_now()
    po.decision_reason = reason.strip() if reason else None
    po.status = POStatus.APPROVED if approve else POStatus.REJECTED

    db.add(
        AuditLog(
            actor_user_id=reviewer.id,
            action="PO_APPROVED" if approve else "PO_REJECTED",
            entity_type="PurchaseOrder",
            entity_id=str(po.id),
            details={
                "version": po.version,
                "reviewed_version": expected_version,
                "reason": po.decision_reason,
            },
        )
    )
    db.commit()
    db.refresh(po)
    return po