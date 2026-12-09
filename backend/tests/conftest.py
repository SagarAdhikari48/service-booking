"""Test fixtures: an isolated in-memory SQLite DB per test and a TestClient."""
import os

os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ["REDIS_URL"] = ""

from datetime import datetime, timedelta, timezone  
from decimal import Decimal   

import pytest   
from fastapi.testclient import TestClient  
from sqlalchemy import create_engine   
from sqlalchemy.orm import sessionmaker  
from sqlalchemy.pool import StaticPool   

from app.core.security import hash_password   
from app.db.session import get_db   
from app.main import app  
from app.models import Base, Service, User, UserRole   

API = "/api/v1"


@pytest.fixture()
def db():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(engine)


@pytest.fixture()
def client(db):
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _make_user(db, email: str, role: UserRole, password: str = "Password1") -> User:
    user = User(email=email, full_name=email.split("@")[0], hashed_password=hash_password(password), role=role)
    db.add(user)
    db.commit()
    return user


def _token(client, email: str, password: str = "Password1") -> dict[str, str]:
    res = client.post(f"{API}/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.fixture()
def admin_headers(client, db):
    _make_user(db, "admin@test.com", UserRole.ADMIN)
    return _token(client, "admin@test.com")


@pytest.fixture()
def customer_headers(client, db):
    _make_user(db, "alice@test.com", UserRole.CUSTOMER)
    return _token(client, "alice@test.com")


@pytest.fixture()
def other_customer_headers(client, db):
    _make_user(db, "bob@test.com", UserRole.CUSTOMER)
    return _token(client, "bob@test.com")


@pytest.fixture()
def service(db) -> Service:
    s = Service(name="AC Servicing", description="Cool", category="Appliance",
                price=Decimal("2500.00"), duration_minutes=60)
    db.add(s)
    db.commit()
    return s


def future(hours: int = 48) -> str:
    dt = (datetime.now(timezone.utc) + timedelta(hours=hours)).replace(minute=0, second=0, microsecond=0)
    return dt.isoformat()