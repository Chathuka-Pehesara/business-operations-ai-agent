from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.exceptions import AuthenticationError
from app.core.security import create_access_token, verify_password
from app.models.audit import AuditLog
from app.models.user import User


def authenticate_user(db: Session, email: str, password: str) -> tuple[User, str]:
    user = db.scalar(select(User).where(User.email == email))
    if not user or not user.is_active or not verify_password(password, user.password_hash):
        raise AuthenticationError("Invalid email or password")

    token = create_access_token(subject=str(user.id), role=user.role.value)
    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="USER_LOGIN",
            entity_type="User",
            entity_id=str(user.id),
            details={"email": user.email},
        )
    )
    db.commit()
    return user, token