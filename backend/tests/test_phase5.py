from io import BytesIO
import os
import tempfile
import types

from fastapi.testclient import TestClient
from PIL import Image
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.database import Base, get_db
from app.main import create_app


def make_jpeg_bytes(color=(183, 131, 98)):
    img = Image.new("RGB", (640, 480), color)
    buf = BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


@pytest.fixture()
def phase5_client(monkeypatch):
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    upload_dir = tempfile.mkdtemp(prefix="dreamspace_phase5_uploads_")

    test_engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    monkeypatch.setenv("DEBUG", "true")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-dreamspace-phase5-tests-999")
    monkeypatch.setenv("LOCAL_UPLOAD_DIR", upload_dir)
    monkeypatch.setenv("ALLOW_LOCAL_UPLOAD_FALLBACK", "true")
    monkeypatch.setenv("AI_PROVIDER", "pollinations")
    monkeypatch.setenv("AI_API_KEY", "sk_test_phase5")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()

    monkeypatch.setattr("app.routes.designs.SessionLocal", TestingSessionLocal)
    monkeypatch.setattr(
        "app.services.ai_service.PollinationsImageProvider.generate",
        lambda self, prompt, source_image_bytes, source_image_url: make_jpeg_bytes(
            color=(137, 149, 130)
        ),
    )

    app = create_app()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        reg1 = client.post(
            "/api/auth/register",
            json={
                "name": "Phase5 User",
                "email": "user1@dreamspace.studio",
                "password": "TestPassword1",
            },
        )
        reg2 = client.post(
            "/api/auth/register",
            json={
                "name": "Other User",
                "email": "user2@dreamspace.studio",
                "password": "TestPassword1",
            },
        )
        yield client, reg1.json()["access_token"], reg2.json()["access_token"]

    test_engine.dispose()
    get_settings.cache_clear()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_projects_history_favorites_rename_and_delete(phase5_client):
    client, token1, token2 = phase5_client
    h1 = {"Authorization": f"Bearer {token1}"}
    h2 = {"Authorization": f"Bearer {token2}"}

    up = client.post(
        "/api/uploads/image",
        headers=h1,
        files={"file": ("room.jpg", make_jpeg_bytes(), "image/jpeg")},
    )
    img_url = up.json()["image_url"]

    # Create two projects + one variation
    g1 = client.post(
        "/api/designs/generate",
        headers=h1,
        json={
            "title": "Dhanmondi Bedroom",
            "room_type": "Bedroom",
            "selected_style": "Japandi",
            "original_image_url": img_url,
        },
    )
    p1_id = g1.json()["project_id"]

    client.post(
        f"/api/designs/{p1_id}/variations",
        headers=h1,
        json={"additional_instructions": "Add warmer floor lamp."},
    )

    g2 = client.post(
        "/api/designs/generate",
        headers=h1,
        json={
            "title": "Gulshan Study",
            "room_type": "Home Office",
            "selected_style": "Minimalist",
            "original_image_url": img_url,
        },
    )
    p2_id = g2.json()["project_id"]

    # List projects & check variation history count
    listed = client.get("/api/projects", headers=h1)
    assert listed.status_code == 200
    assert listed.json()["total"] == 2
    p1_detail = client.get(f"/api/projects/{p1_id}", headers=h1).json()
    assert len(p1_detail["variations"]) == 2

    # Filter by style & search
    filtered = client.get("/api/projects?style=Minimalist&search=Gulshan", headers=h1)
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["id"] == p2_id

    # Toggle favorite
    fav_res = client.post(f"/api/projects/{p1_id}/favorite", headers=h1)
    assert fav_res.status_code == 200
    assert fav_res.json()["favorite"] is True

    fav_list = client.get("/api/favorites", headers=h1)
    assert fav_list.status_code == 200
    assert fav_list.json()["total"] == 1
    assert fav_list.json()["items"][0]["id"] == p1_id

    # Rename project
    ren_res = client.patch(
        f"/api/projects/{p1_id}",
        headers=h1,
        json={"title": "Renamed Japandi Suite"},
    )
    assert ren_res.status_code == 200
    assert ren_res.json()["title"] == "Renamed Japandi Suite"

    # Cross-user isolation
    assert client.get(f"/api/projects/{p1_id}", headers=h2).status_code == 403
    assert client.patch(f"/api/projects/{p1_id}", headers=h2, json={"title": "Hack"}).status_code == 403
    assert client.delete(f"/api/projects/{p1_id}", headers=h2).status_code == 403

    # Delete project cascades cleanly
    del_res = client.delete(f"/api/projects/{p1_id}", headers=h1)
    assert del_res.status_code == 200
    assert client.get(f"/api/projects/{p1_id}", headers=h1).status_code == 404
    assert client.get("/api/favorites", headers=h1).json()["total"] == 0


def test_persisted_assistant_conversations_and_gemini(phase5_client, monkeypatch):
    client, token1, token2 = phase5_client
    h1 = {"Authorization": f"Bearer {token1}"}
    h2 = {"Authorization": f"Bearer {token2}"}

    # Initial list auto-creates greeting conversation
    convs = client.get("/api/assistant/conversations", headers=h1)
    assert convs.status_code == 200
    assert convs.json()["total"] == 1
    conv_id = convs.json()["items"][0]["id"]

    # Send message without GEMINI_API_KEY -> contextual fallback persisted
    msg1 = client.post(
        f"/api/assistant/conversations/{conv_id}/messages",
        headers=h1,
        json={
            "content": "Which wall color would work with wooden furniture?",
            "studio_context": {
                "room_type": "Bedroom",
                "selected_style": "Japandi",
                "budget": "৳75,000 – ৳2,00,000",
            },
        },
    )
    assert msg1.status_code == 200
    assert msg1.json()["used_gemini"] is False
    assert "Warm Ivory" in msg1.json()["assistant_message"]["content"]

    # Configure GEMINI_API_KEY and verify Gemini reply persists
    monkeypatch.setenv("GEMINI_API_KEY", "fake-gemini-key")
    get_settings.cache_clear()

    class FakeInteractions:
        def create(self, **kwargs):
            assert kwargs["model"] == "gemini-4-hydrogen"
            assert "Japandi" in kwargs["system_instruction"]
            return types.SimpleNamespace(
                output_text="Pair 2700K warm linen sconces with a low oak bed (estimated ৳9,500 – ৳13,000)."
            )

    class FakeClient:
        def __init__(self, api_key):
            self.interactions = FakeInteractions()

    monkeypatch.setattr("google.genai.Client", FakeClient)

    msg2 = client.post(
        f"/api/assistant/conversations/{conv_id}/messages",
        headers=h1,
        json={
            "content": "Suggest lighting in BDT.",
            "studio_context": {
                "room_type": "Bedroom",
                "selected_style": "Japandi",
                "budget": "৳75,000 – ৳2,00,000",
            },
        },
    )
    assert msg2.status_code == 200
    assert msg2.json()["used_gemini"] is True
    assert msg2.json()["model"] == "gemini-4-hydrogen"

    # Fetch conversation verifies all 5 messages (greeting + 2 user + 2 assistant) persisted
    detail = client.get(f"/api/assistant/conversations/{conv_id}", headers=h1)
    assert detail.status_code == 200
    assert len(detail.json()["messages"]) == 5

    # Cross-user conversation isolation
    assert client.get(f"/api/assistant/conversations/{conv_id}", headers=h2).status_code == 403
    assert client.delete(f"/api/assistant/conversations/{conv_id}", headers=h2).status_code == 403

    # Owner deletes conversation
    assert client.delete(f"/api/assistant/conversations/{conv_id}", headers=h1).status_code == 200
