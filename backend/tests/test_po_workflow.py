from decimal import Decimal
import pytest
from sqlalchemy.orm import Session
from app.core.exceptions import ConflictError, PermissionDeniedError
from app.models.purchase_order import POStatus
from app.models.supplier import Supplier
from app.services.po_service import create_po_draft, decide_po, submit_po_for_approval


def test_po_totals_self_approval_block_and_version_check(db_session: Session, seed_users):
    staff = seed_users["staff"]
    manager = seed_users["manager"]

    supplier = Supplier(name="Lanka Textiles", contact_email="sales@lankatextiles.lk")
    db_session.add(supplier)
    db_session.commit()
    db_session.refresh(supplier)

    po = create_po_draft(
        db=db_session,
        creator=staff,
        supplier_id=supplier.id,
        currency="USD",
        lines=[
            {"item_sku": "YRN-COT-01", "description": "Cotton Yarn 50kg", "quantity": "50", "unit_price": "4.50"},
        ],
    )
    assert po.total_amount == Decimal("225.00")
    assert po.status == POStatus.DRAFT

    submit_po_for_approval(db=db_session, po_id=po.id, actor=staff)

    with pytest.raises(PermissionDeniedError):
        decide_po(db=db_session, po_id=po.id, reviewer=staff, approve=True, expected_version=1)

    with pytest.raises(ConflictError):
        decide_po(db=db_session, po_id=po.id, reviewer=manager, approve=True, expected_version=99)

    approved = decide_po(
        db=db_session,
        po_id=po.id,
        reviewer=manager,
        approve=True,
        expected_version=1,
        reason="Verified low cotton yarn stock",
    )
    assert approved.status == POStatus.APPROVED
    assert approved.reviewed_version == 1