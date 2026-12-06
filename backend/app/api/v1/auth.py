# backend/app/api/v1/auth.py
from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db
from app.core.exceptions import ConflictError
from app.core.security import create_access_token, hash_password
from app.models.audit import AuditLog
from app.models.user import User, UserRole
from app.services.auth_service import authenticate_user
from app.schemas.auth import LoginRequest, TokenResponse, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    role: UserRole = UserRole.STAFF


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise ConflictError("An account with this email already exists")

    # Prevent privilege escalation via self-registration
    safe_role = payload.role if payload.role in {UserRole.STAFF, UserRole.VIEWER} else UserRole.VIEWER

    user = User(
        email=payload.email.strip().lower(),
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=safe_role,
        is_active=True,
    )
    db.add(user)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="USER_REGISTERED",
            entity_type="User",
            entity_id=str(user.id),
            details={"email": user.email, "role": user.role.value},
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id), role=user.role.value)
    return TokenResponse(access_token=token)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    _, token = authenticate_user(db=db, email=payload.email, password=payload.password)
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user