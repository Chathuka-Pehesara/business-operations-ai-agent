# backend/app/api/v1/router.py
from fastapi import APIRouter
from app.api.v1 import auth, inventory, purchase_orders, suppliers

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(inventory.router)
api_router.include_router(suppliers.router)
api_router.include_router(purchase_orders.router)