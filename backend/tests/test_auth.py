import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.database import Base, get_db
from app.main import create_app


@pytest.fixture()
def client(monkeypatch):
    """Create an isolated FastAPI TestClient backed by a fresh temporary database."""
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)

    test_engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    monkeypatch.setenv("DEBUG", "true")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-dreamspace-unit-tests-123")
    monkeypatch.setenv("AI_PROVIDER", "")
    monkeypatch.setenv("AI_API_KEY", "")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()

    app = create_app()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client, test_engine

    test_engine.dispose()
    get_settings.cache_clear()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_schema_creates_all_required_tables(client):
    _, test_engine = client
    inspector = inspect(test_engine)
    tables = set(inspector.get_table_names())
    assert {
        "users",
        "projects",
        "generated_designs",
        "favorites",
        "conversations",
        "messages",
    }.issubset(tables)


def test_register_login_and_me_flow(client):
    test_client, _ = client

    reg_res = test_client.post(
        "/api/auth/register",
        json={
            "name": "Ayesha Rahman",
            "email": "Ayesha@DreamSpace.studio",
            "password": "StrongPassword123",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["token_type"] == "bearer"
    assert reg_data["user"]["email"] == "ayesha@dreamspace.studio"
    assert "password_hash" not in reg_data["user"]

    # Duplicate registration must return 409 Conflict
    dup_res = test_client.post(
        "/api/auth/register",
        json={
            "name": "Duplicate",
            "email": "ayesha@dreamspace.studio",
            "password": "StrongPassword123",
        },
    )
    assert dup_res.status_code == 409

    # Login with valid credentials
    login_res = test_client.post(
        "/api/auth/login",
        json={
            "email": "ayesha@dreamspace.studio",
            "password": "StrongPassword123",
        },
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # Invalid password rejected
    bad_login = test_client.post(
        "/api/auth/login",
        json={
            "email": "ayesha@dreamspace.studio",
            "password": "WrongPassword1",
        },
    )
    assert bad_login.status_code == 401

    # Protected profile endpoint rejects unauthenticated calls
    unauth_me = test_client.get("/api/users/me")
    assert unauth_me.status_code == 401

    # Protected profile endpoint succeeds with JWT Bearer token
    me_res = test_client.get(
        "/api/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["name"] == "Ayesha Rahman"


def test_update_profile_and_password_flows(client):
    test_client, _ = client

    reg_res = test_client.post(
        "/api/auth/register",
        json={
            "name": "Tariq Hasan",
            "email": "tariq@example.com",
            "password": "InitialPassword1",
        },
    )
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    patch_res = test_client.patch(
        "/api/users/me",
        headers=headers,
        json={
            "name": "Tariq H.",
            "location": "Dhaka, Bangladesh",
            "default_style": "Minimalist",
            "default_budget": "৳2,00,000 – ৳5,00,000",
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["name"] == "Tariq H."
    assert patch_res.json()["default_style"] == "Minimalist"

    # Change password
    change_res = test_client.post(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": "InitialPassword1",
            "new_password": "UpdatedPassword2",
        },
    )
    assert change_res.status_code == 200

    # Forgot + Reset password flow
    forgot_res = test_client.post(
        "/api/auth/forgot-password",
        json={"email": "tariq@example.com"},
    )
    assert forgot_res.status_code == 200
    dev_token = forgot_res.json()["dev_reset_token"]
    assert dev_token

    reset_res = test_client.post(
        "/api/auth/reset-password",
        json={
            "token": dev_token,
            "new_password": "FinalResetPassword3",
        },
    )
    assert reset_res.status_code == 200

    # Login with reset password
    login_res = test_client.post(
        "/api/auth/login",
        json={
            "email": "tariq@example.com",
            "password": "FinalResetPassword3",
        },
    )
    assert login_res.status_code == 200


def test_health_ai_honestly_reports_disconnected(client):
    test_client, _ = client
    res = test_client.get("/api/health/ai")
    assert res.status_code == 200
    assert res.json()["connected"] is False
