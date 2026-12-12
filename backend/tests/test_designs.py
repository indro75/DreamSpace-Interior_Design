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


def make_jpeg_bytes(color=(180, 140, 110), size=(640, 480)):
    img = Image.new("RGB", size, color)
    buf = BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


@pytest.fixture()
def design_client(monkeypatch):
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    upload_dir = tempfile.mkdtemp(prefix="dreamspace_design_uploads_")

    test_engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    monkeypatch.setenv("DEBUG", "true")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-dreamspace-design-tests-789")
    monkeypatch.setenv("LOCAL_UPLOAD_DIR", upload_dir)
    monkeypatch.setenv("ALLOW_LOCAL_UPLOAD_FALLBACK", "true")
    monkeypatch.setenv("AI_PROVIDER", "")
    monkeypatch.setenv("AI_API_KEY", "")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()

    # Ensure background tasks use the isolated test session factory
    monkeypatch.setattr("app.routes.designs.SessionLocal", TestingSessionLocal)

    app = create_app()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        reg = client.post(
            "/api/auth/register",
            json={
                "name": "Designer One",
                "email": "designer@dreamspace.studio",
                "password": "TestPassword1",
            },
        )
        token = reg.json()["access_token"]
        yield client, token

    test_engine.dispose()
    get_settings.cache_clear()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_generate_rejects_unauthenticated_and_disconnected_provider(design_client):
    client, token = design_client

    # Unauthenticated rejected
    unauth = client.post(
        "/api/designs/generate",
        json={
            "room_type": "Bedroom",
            "selected_style": "Japandi",
            "original_image_url": "https://images.unsplash.com/photo-1513694203232-719a280e022f",
        },
    )
    assert unauth.status_code == 401

    # Disconnected provider returns 503 instead of simulating success
    headers = {"Authorization": f"Bearer {token}"}
    disconn = client.post(
        "/api/designs/generate",
        headers=headers,
        json={
            "room_type": "Bedroom",
            "selected_style": "Japandi",
            "original_image_url": "https://images.unsplash.com/photo-1513694203232-719a280e022f",
        },
    )
    assert disconn.status_code == 503


def test_enhance_prompt_fallback_and_gemini(design_client, monkeypatch):
    client, token = design_client
    headers = {"Authorization": f"Bearer {token}"}

    # Fallback when GEMINI_API_KEY unset
    fallback_res = client.post(
        "/api/designs/enhance-prompt",
        headers=headers,
        json={
            "room_type": "Living Room",
            "selected_style": "Scandinavian",
            "additional_instructions": "Add birch shelving.",
        },
    )
    assert fallback_res.status_code == 200
    assert fallback_res.json()["used_gemini"] is False
    assert "Scandinavian" in fallback_res.json()["prompt"]

    # With GEMINI_API_KEY configured (mocked SDK client)
    monkeypatch.setenv("GEMINI_API_KEY", "fake-gemini-key")
    get_settings.cache_clear()

    class FakeInteractions:
        def create(self, **kwargs):
            assert kwargs["model"] == "gemini-4-hydrogen"
            return types.SimpleNamespace(
                output_text="Preserve existing balcony glazing and ceiling lines; apply Scandinavian pale ash furniture and warm linen lighting."
            )

    class FakeClient:
        def __init__(self, api_key):
            self.interactions = FakeInteractions()

    monkeypatch.setattr("google.genai.Client", FakeClient)

    gemini_res = client.post(
        "/api/designs/enhance-prompt",
        headers=headers,
        json={
            "room_type": "Living Room",
            "selected_style": "Scandinavian",
        },
    )
    assert gemini_res.status_code == 200
    body = gemini_res.json()
    assert body["used_gemini"] is True
    assert body["model"] == "gemini-4-hydrogen"
    assert "Scandinavian pale ash" in body["prompt"]


def test_async_pollinations_generation_and_variation_lifecycle(design_client, monkeypatch):
    client, token = design_client
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Upload local room photograph
    up = client.post(
        "/api/uploads/image",
        headers=headers,
        files={"file": ("room.jpg", make_jpeg_bytes(), "image/jpeg")},
    )
    assert up.status_code == 201
    uploaded_url = up.json()["image_url"]

    # 2. Configure Pollinations provider
    monkeypatch.setenv("AI_PROVIDER", "pollinations")
    monkeypatch.setenv("AI_API_KEY", "sk_test_pollinations")
    get_settings.cache_clear()

    fake_output_bytes = make_jpeg_bytes(color=(137, 149, 130), size=(800, 600))

    def fake_generate(self, prompt, source_image_bytes, source_image_url):
        assert len(source_image_bytes) > 0
        assert "Japandi" in prompt
        return fake_output_bytes

    monkeypatch.setattr(
        "app.services.ai_service.PollinationsImageProvider.generate",
        fake_generate,
    )

    # 3. Trigger generation (FastAPI TestClient executes BackgroundTasks before returning)
    gen = client.post(
        "/api/designs/generate",
        headers=headers,
        json={
            "room_type": "Bedroom",
            "selected_style": "Japandi",
            "original_image_url": uploaded_url,
            "additional_instructions": "Warm oak bed and sheer drapes.",
        },
    )
    assert gen.status_code == 202
    design_id = gen.json()["design_id"]
    project_id = gen.json()["project_id"]

    # 4. Poll status -> completed with generated image URL served cleanly
    status_res = client.get(f"/api/designs/{design_id}/status", headers=headers)
    assert status_res.status_code == 200
    status_data = status_res.json()
    assert status_data["generation_status"] == "completed"
    assert status_data["generated_image_url"].startswith("/api/uploads/files/")
    assert client.get(status_data["generated_image_url"]).status_code == 200

    # 5. Another user cannot read status or create variations
    other_reg = client.post(
        "/api/auth/register",
        json={
            "name": "Other User",
            "email": "other2@dreamspace.studio",
            "password": "TestPassword1",
        },
    )
    other_headers = {"Authorization": f"Bearer {other_reg.json()['access_token']}"}
    assert (
        client.get(f"/api/designs/{design_id}/status", headers=other_headers).status_code
        == 403
    )

    # 6. Owner creates a variation
    var_res = client.post(
        f"/api/designs/{project_id}/variations",
        headers=headers,
        json={"additional_instructions": "Softer warm lighting."},
    )
    assert var_res.status_code == 202
    var_status = client.get(
        f"/api/designs/{var_res.json()['design_id']}/status", headers=headers
    )
    assert var_status.status_code == 200
    assert var_status.json()["generation_status"] == "completed"


def test_failed_generation_records_failed_status(design_client, monkeypatch):
    client, token = design_client
    headers = {"Authorization": f"Bearer {token}"}

    up = client.post(
        "/api/uploads/image",
        headers=headers,
        files={"file": ("room.jpg", make_jpeg_bytes(), "image/jpeg")},
    )
    uploaded_url = up.json()["image_url"]

    monkeypatch.setenv("AI_PROVIDER", "pollinations")
    monkeypatch.setenv("AI_API_KEY", "sk_test_pollinations")
    get_settings.cache_clear()

    def failing_generate(self, prompt, source_image_bytes, source_image_url):
        raise RuntimeError("Upstream provider rate limited (429).")

    monkeypatch.setattr(
        "app.services.ai_service.PollinationsImageProvider.generate",
        failing_generate,
    )

    gen = client.post(
        "/api/designs/generate",
        headers=headers,
        json={
            "room_type": "Bedroom",
            "selected_style": "Japandi",
            "original_image_url": uploaded_url,
        },
    )
    assert gen.status_code == 202
    status_res = client.get(
        f"/api/designs/{gen.json()['design_id']}/status", headers=headers
    )
    assert status_res.status_code == 200
    assert status_res.json()["generation_status"] == "failed"
    assert "429" in status_res.json()["error_message"]
