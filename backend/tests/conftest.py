import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.core.security import create_access_token, hash_password
from app.db.base import Base
from app.main import app
from app.models.user import User, UserRole


@pytest.fixture()
def db_session() -> Session:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(db_session: Session) -> TestClient:
    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def seed_users(db_session: Session) -> dict[str, User]:
    users = {
        "staff": User(
            email="staff@example.com",
            full_name="Staff User",
            password_hash=hash_password("Pass1234!"),
            role=UserRole.STAFF,
        ),
        "manager": User(
            email="manager@example.com",
            full_name="Manager User",
            password_hash=hash_password("Pass1234!"),
            role=UserRole.OPS_MANAGER,
        ),
        "viewer": User(
            email="viewer@example.com",
            full_name="Viewer User",
            password_hash=hash_password("Pass1234!"),
            role=UserRole.VIEWER,
        ),
    }
    db_session.add_all(users.values())
    db_session.commit()
    for u in users.values():
        db_session.refresh(u)
    return users


def auth_header(user: User) -> dict[str, str]:
    token = create_access_token(subject=str(user.id), role=user.role.value)
    return {"Authorization": f"Bearer {token}"}