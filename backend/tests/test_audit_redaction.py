import json
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.audit import AuditLog
from app.models.user import User


def test_login_audit_log_excludes_password_and_token(
    client: TestClient, db_session: Session, seed_users: dict[str, User]
):
    staff = seed_users["staff"]
    raw_password = "Pass1234!"

    res = client.post(
        "/api/v1/auth/login",
        json={"email": staff.email, "password": raw_password},
    )
    assert res.status_code == 200
    issued_token = res.json()["access_token"]

    log = db_session.scalar(
        select(AuditLog)
        .where(AuditLog.action == "USER_LOGIN", AuditLog.actor_user_id == staff.id)
        .order_by(AuditLog.id.desc())
    )
    assert log is not None

    serialized_details = json.dumps(log.details)
    assert raw_password not in serialized_details
    assert issued_token not in serialized_details
    assert "password" not in log.details
    assert "access_token" not in log.details
    assert log.details == {"email": staff.email}


def test_audit_log_validator_redacts_nested_secrets(db_session: Session, seed_users: dict[str, User]):
    staff = seed_users["staff"]

    log = AuditLog(
        actor_user_id=staff.id,
        action="TEST_SENSITIVE_PAYLOAD",
        entity_type="User",
        entity_id=str(staff.id),
        details={
            "email": staff.email,
            "password": "SuperSecretPassword!",
            "nested": {
                "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.fake",
                "api_key": "sk-live-12345",
                "safe_field": "kept-intact",
            },
        },
    )
    db_session.add(log)
    db_session.commit()
    db_session.refresh(log)

    assert log.details["email"] == staff.email
    assert log.details["password"] == "[REDACTED]"
    assert log.details["nested"]["access_token"] == "[REDACTED]"
    assert log.details["nested"]["api_key"] == "[REDACTED]"
    assert log.details["nested"]["safe_field"] == "kept-intact"