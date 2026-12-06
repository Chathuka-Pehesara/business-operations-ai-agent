from typing import Any
from sqlalchemy import ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, validates
from app.db.base import Base, TimestampMixin

SENSITIVE_KEYS = {
    "password",
    "password_hash",
    "token",
    "access_token",
    "refresh_token",
    "secret",
    "secret_key",
    "jwt_secret_key",
    "api_key",
    "authorization",
}


def redact_sensitive_data(data: Any) -> Any:
    if isinstance(data, dict):
        cleaned = {}
        for key, value in data.items():
            normalized = str(key).lower()
            if normalized in SENSITIVE_KEYS or any(
                s in normalized for s in ("password", "token", "secret", "api_key")
            ):
                cleaned[key] = "[REDACTED]"
            else:
                cleaned[key] = redact_sensitive_data(value)
        return cleaned
    if isinstance(data, list):
        return [redact_sensitive_data(item) for item in data]
    return data


class AuditLog(Base, TimestampMixin):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    actor_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    entity_type: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    @validates("details")
    def _sanitize_details(self, _key: str, value: dict | None) -> dict:
        if not value:
            return {}
        return redact_sensitive_data(value)