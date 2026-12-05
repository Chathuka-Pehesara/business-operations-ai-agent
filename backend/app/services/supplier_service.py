from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.exceptions import BusinessRuleError
from app.models.supplier import SupplierOffer


def compare_offers_for_sku(db: Session, item_sku: str, order_qty: Decimal) -> list[dict]:
    if order_qty <= Decimal("0"):
        raise BusinessRuleError("Order quantity must be greater than zero")

    stmt = select(SupplierOffer).where(
        SupplierOffer.item_sku == item_sku, SupplierOffer.is_active.is_(True)
    )
    offers = list(db.scalars(stmt).all())

    ranked = []
    for offer in offers:
        meets_moq = order_qty >= offer.min_order_qty
        estimated_total = (offer.unit_price * order_qty).quantize(Decimal("0.01"))
        ranked.append(
            {
                "offer_id": offer.id,
                "supplier_id": offer.supplier_id,
                "item_sku": offer.item_sku,
                "unit_price": offer.unit_price,
                "currency": offer.currency,
                "unit": offer.unit,
                "min_order_qty": offer.min_order_qty,
                "meets_moq": meets_moq,
                "lead_time_days": offer.lead_time_days,
                "estimated_total": estimated_total,
                "last_updated_at": offer.last_updated_at,
            }
        )

    ranked.sort(key=lambda row: (not row["meets_moq"], row["estimated_total"], row["lead_time_days"]))
    return ranked