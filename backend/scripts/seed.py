from decimal import Decimal
from sqlalchemy import select
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.inventory import InventoryItem
from app.models.supplier import Supplier, SupplierOffer
from app.models.user import User, UserRole


def seed() -> None:
    db = SessionLocal()
    try:
        demo_users = [
            ("admin@bizops.local", "Admin User", "AdminPass123!", UserRole.ADMIN),
            ("manager@bizops.local", "Ops Manager", "ManagerPass123!", UserRole.OPS_MANAGER),
            ("staff@bizops.local", "Staff Member", "StaffPass123!", UserRole.STAFF),
            ("viewer@bizops.local", "Read Viewer", "ViewerPass123!", UserRole.VIEWER),
        ]
        for email, full_name, password, role in demo_users:
            if not db.scalar(select(User).where(User.email == email)):
                db.add(
                    User(
                        email=email,
                        full_name=full_name,
                        password_hash=hash_password(password),
                        role=role,
                    )
                )

        items = [
            ("YRN-COT-01", "Cotton Yarn", "Raw Materials", "kg", Decimal("12.000"), Decimal("20.000")),
            ("PKG-BOX-02", "Corrugated Carton Box", "Packaging", "pcs", Decimal("350.000"), Decimal("100.000")),
        ]
        for sku, name, category, unit, qty, reorder in items:
            if not db.scalar(select(InventoryItem).where(InventoryItem.sku == sku)):
                db.add(
                    InventoryItem(
                        sku=sku,
                        name=name,
                        category=category,
                        unit=unit,
                        quantity=qty,
                        reorder_level=reorder,
                    )
                )

        db.flush()

        s1 = db.scalar(select(Supplier).where(Supplier.name == "Apex Textiles"))
        if not s1:
            s1 = Supplier(name="Apex Textiles", contact_email="quotes@apextextiles.example")
            db.add(s1)
            db.flush()
            db.add(
                SupplierOffer(
                    supplier_id=s1.id,
                    item_sku="YRN-COT-01",
                    unit_price=Decimal("4.20"),
                    currency="USD",
                    unit="kg",
                    min_order_qty=Decimal("25.000"),
                    lead_time_days=5,
                )
            )

        s2 = db.scalar(select(Supplier).where(Supplier.name == "Harbor Fiber Supply"))
        if not s2:
            s2 = Supplier(name="Harbor Fiber Supply", contact_email="sales@harborfiber.example")
            db.add(s2)
            db.flush()
            db.add(
                SupplierOffer(
                    supplier_id=s2.id,
                    item_sku="YRN-COT-01",
                    unit_price=Decimal("4.65"),
                    currency="USD",
                    unit="kg",
                    min_order_qty=Decimal("10.000"),
                    lead_time_days=2,
                )
            )

        db.commit()
        print("Phase 1 seed completed.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()