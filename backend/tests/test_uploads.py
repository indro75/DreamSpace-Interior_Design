from io import BytesIO
import os
import tempfile

from fastapi.testclient import TestClient
from PIL import Image
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.database import Base, get_db
from app.main import create_app


def make_test_image_bytes(fmt="PNG", size=(2400, 1600), mode="RGBA"):
    img = Image.new(mode, size, (183, 131, 98, 220) if mode == "RGBA" else (183, 131, 98))
    buf = BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


@pytest.fixture()
def upload_client(monkeypatch):
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    upload_dir = tempfile.mkdtemp(prefix="dreamspace_uploads_")

    test_engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    monkeypatch.setenv("DEBUG", "true")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-dreamspace-upload-tests-456")
    monkeypatch.setenv("LOCAL_UPLOAD_DIR", upload_dir)
    monkeypatch.setenv("ALLOW_LOCAL_UPLOAD_FALLBACK", "true")
    monkeypatch.setenv("CLOUDINARY_CLOUD_NAME", "")
    monkeypatch.setenv("CLOUDINARY_API_KEY", "")
    monkeypatch.setenv("CLOUDINARY_API_SECRET", "")
    get_settings.cache_clear()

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
                "name": "Upload Tester",
                "email": "uploader@dreamspace.studio",
                "password": "TestPassword1",
            },
        )
        token = reg.json()["access_token"]
        user_id = reg.json()["user"]["id"]
        yield client, token, user_id

    test_engine.dispose()
    get_settings.cache_clear()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_upload_requires_authentication(upload_client):
    client, _, _ = upload_client
    img_bytes = make_test_image_bytes(size=(800, 600), mode="RGB")
    res = client.post(
        "/api/uploads/image",
        files={"file": ("room.png", img_bytes, "image/png")},
    )
    assert res.status_code == 401


def test_upload_optimizes_resizes_serves_and_deletes_local_fallback(upload_client):
    client, token, user_id = upload_client
    headers = {"Authorization": f"Bearer {token}"}

    # 2400x1600 RGBA PNG should resize cleanly down to <= 1920px RGB JPEG
    img_bytes = make_test_image_bytes(fmt="PNG", size=(2400, 1600), mode="RGBA")
    res = client.post(
        "/api/uploads/image",
        headers=headers,
        files={"file": ("my-bedroom.png", img_bytes, "image/png")},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["storage_provider"] == "local_storage"
    assert data["width"] == 1920
    assert data["height"] == 1280
    assert data["format"] == "jpg"
    assert data["image_url"].startswith(f"/api/uploads/files/{user_id}/")

    # Fetch stored optimized image
    fetch_res = client.get(data["image_url"])
    assert fetch_res.status_code == 200
    assert fetch_res.headers["content-type"] == "image/jpeg"

    # Reject path traversal / non-UUID filenames
    bad_fetch = client.get(f"/api/uploads/files/{user_id}/not-a-valid-file.jpg")
    assert bad_fetch.status_code == 404

    # Another user cannot delete this upload
    other = client.post(
        "/api/auth/register",
        json={
            "name": "Other User",
            "email": "other@dreamspace.studio",
            "password": "TestPassword1",
        },
    )
    other_token = other.json()["access_token"]
    forbid_del = client.request(
        "DELETE",
        "/api/uploads/image",
        headers={"Authorization": f"Bearer {other_token}"},
        json={
            "public_id": data["public_id"],
            "storage_provider": "local_storage",
        },
    )
    assert forbid_del.status_code == 403

    # Owner can delete cleanly
    del_res = client.request(
        "DELETE",
        "/api/uploads/image",
        headers=headers,
        json={
            "public_id": data["public_id"],
            "storage_provider": "local_storage",
        },
    )
    assert del_res.status_code == 200
    assert client.get(data["image_url"]).status_code == 404


def test_upload_rejects_spoofed_and_oversized_files(upload_client, monkeypatch):
    client, token, _ = upload_client
    headers = {"Authorization": f"Bearer {token}"}

    # Spoofed non-image payload with image/jpeg content-type
    spoof_res = client.post(
        "/api/uploads/image",
        headers=headers,
        files={"file": ("fake.jpg", b"not-actually-an-image", "image/jpeg")},
    )
    assert spoof_res.status_code == 400

    # Unsupported MIME type
    mime_res = client.post(
        "/api/uploads/image",
        headers=headers,
        files={"file": ("doc.svg", b"<svg></svg>", "image/svg+xml")},
    )
    assert mime_res.status_code == 415

    # Exceeds MAX_IMAGE_UPLOAD_MB
    monkeypatch.setenv("MAX_IMAGE_UPLOAD_MB", "1")
    get_settings.cache_clear()
    oversized = b"x" * (1024 * 1024 + 50)
    big_res = client.post(
        "/api/uploads/image",
        headers=headers,
        files={"file": ("huge.jpg", oversized, "image/jpeg")},
    )
    assert big_res.status_code == 413


def test_cloudinary_upload_and_delete_when_configured(upload_client, monkeypatch):
    client, token, user_id = upload_client
    headers = {"Authorization": f"Bearer {token}"}

    monkeypatch.setenv("CLOUDINARY_CLOUD_NAME", "demo-cloud")
    monkeypatch.setenv("CLOUDINARY_API_KEY", "demo-key")
    monkeypatch.setenv("CLOUDINARY_API_SECRET", "demo-secret")
    get_settings.cache_clear()

    uploaded_calls = []
    destroyed_calls = []

    def fake_upload(file_obj, **kwargs):
        uploaded_calls.append(kwargs)
        return {
            "secure_url": f"https://res.cloudinary.com/demo-cloud/image/upload/v1/{kwargs['folder']}/{kwargs['public_id']}.jpg",
            "public_id": f"{kwargs['folder']}/{kwargs['public_id']}",
            "width": 1200,
            "height": 900,
            "format": "jpg",
            "bytes": len(file_obj.getvalue()),
        }

    def fake_destroy(public_id, **kwargs):
        destroyed_calls.append((public_id, kwargs))
        return {"result": "ok"}

    monkeypatch.setattr("app.services.image_service.cloudinary.uploader.upload", fake_upload)
    monkeypatch.setattr("app.services.image_service.cloudinary.uploader.destroy", fake_destroy)

    img_bytes = make_test_image_bytes(fmt="WEBP", size=(1200, 900), mode="RGB")
    res = client.post(
        "/api/uploads/image",
        headers=headers,
        files={"file": ("living.webp", img_bytes, "image/webp")},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["storage_provider"] == "cloudinary"
    assert data["image_url"].startswith("https://res.cloudinary.com/demo-cloud/")
    assert len(uploaded_calls) == 1
    assert uploaded_calls[0]["folder"] == f"dreamspace/rooms/{user_id}"

    del_res = client.request(
        "DELETE",
        "/api/uploads/image",
        headers=headers,
        json={"public_id": data["public_id"], "storage_provider": "cloudinary"},
    )
    assert del_res.status_code == 200
    assert len(destroyed_calls) == 1
