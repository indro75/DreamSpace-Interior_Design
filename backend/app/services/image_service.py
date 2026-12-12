from io import BytesIO
from pathlib import Path
import re
import uuid

import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import get_settings

ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}
SAFE_FILENAME_RE = re.compile(r"^[a-f0-9-]{36}\.jpg$")

Image.MAX_IMAGE_PIXELS = 40_000_000


def get_image_storage_status() -> dict:
    """Report active image storage mode (Cloudinary cloud vs local dev fallback)."""
    settings = get_settings()
    if settings.cloudinary_connected:
        return {
            "connected": True,
            "provider": "cloudinary",
            "reason": "Cloudinary cloud storage is configured.",
        }
    if settings.ALLOW_LOCAL_UPLOAD_FALLBACK:
        return {
            "connected": True,
            "provider": "local_storage",
            "reason": "Using local backend storage fallback (configure Cloudinary env vars for cloud CDN).",
        }
    return {
        "connected": False,
        "provider": None,
        "reason": "Cloudinary credentials are missing and local fallback is disabled.",
    }


def _get_local_upload_root() -> Path:
    settings = get_settings()
    root = Path(settings.LOCAL_UPLOAD_DIR)
    if not root.is_absolute():
        backend_root = Path(__file__).resolve().parents[2]
        root = backend_root / root
    root.mkdir(parents=True, exist_ok=True)
    return root.resolve()


def _configure_cloudinary() -> None:
    settings = get_settings()
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME.strip(),
        api_key=settings.CLOUDINARY_API_KEY.strip(),
        api_secret=settings.CLOUDINARY_API_SECRET.strip(),
        secure=True,
    )


def validate_and_optimize_image(
    raw_bytes: bytes, content_type: str | None
) -> tuple[bytes, int, int, str]:
    """Verify image integrity, normalize orientation, resize, and strip EXIF metadata."""
    settings = get_settings()
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported image type. Please upload a JPG, PNG, or WEBP photograph.",
        )

    try:
        with Image.open(BytesIO(raw_bytes)) as probe_img:
            detected_format = (probe_img.format or "").upper()
            probe_img.verify()
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File is not a valid JPG, PNG, or WEBP image.",
        ) from exc

    if detected_format not in ALLOWED_PIL_FORMATS:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported image format. Only JPG, PNG, and WEBP images are allowed.",
        )

    with Image.open(BytesIO(raw_bytes)) as source_img:
        transposed = ImageOps.exif_transpose(source_img)

        if transposed.mode in ("RGBA", "LA") or (
            transposed.mode == "P" and "transparency" in transposed.info
        ):
            rgba = transposed.convert("RGBA")
            canvas = Image.new("RGB", rgba.size, (252, 251, 248))
            canvas.paste(rgba, mask=rgba.split()[3])
            processed = canvas
        elif transposed.mode != "RGB":
            processed = transposed.convert("RGB")
        else:
            processed = transposed.copy()

        max_dim = settings.MAX_IMAGE_DIMENSION
        if max(processed.size) > max_dim:
            processed.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

        width, height = processed.size
        output = BytesIO()
        processed.save(
            output,
            format="JPEG",
            quality=90,
            optimize=True,
            progressive=True,
        )
        optimized_bytes = output.getvalue()

    return optimized_bytes, width, height, "jpg"


def store_image_bytes(
    image_bytes: bytes,
    user_id: uuid.UUID,
    original_filename: str = "design.jpg",
    cloudinary_subfolder: str = "rooms",
) -> dict:
    """Validate/optimize raw image bytes and persist to Cloudinary or local fallback."""
    settings = get_settings()
    optimized_bytes, width, height, fmt = validate_and_optimize_image(
        image_bytes, content_type=None
    )
    file_stem = str(uuid.uuid4())
    safe_orig_name = Path(original_filename or "room.jpg").name

    if settings.cloudinary_connected:
        _configure_cloudinary()
        folder = f"dreamspace/{cloudinary_subfolder}/{user_id}"
        try:
            result = cloudinary.uploader.upload(
                BytesIO(optimized_bytes),
                folder=folder,
                public_id=file_stem,
                resource_type="image",
                format=fmt,
                overwrite=True,
            )
        except Exception as exc:  # pragma: no cover - network failure path
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to upload image to cloud storage.",
            ) from exc

        return {
            "image_url": result["secure_url"],
            "storage_provider": "cloudinary",
            "public_id": result["public_id"],
            "width": result.get("width", width),
            "height": result.get("height", height),
            "format": result.get("format", fmt),
            "bytes": result.get("bytes", len(optimized_bytes)),
            "original_filename": safe_orig_name,
        }

    if not settings.ALLOW_LOCAL_UPLOAD_FALLBACK:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Cloud image storage (Cloudinary) is not configured.",
        )

    upload_root = _get_local_upload_root()
    user_dir = (upload_root / str(user_id)).resolve()
    if upload_root not in user_dir.parents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid upload path.")

    user_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{file_stem}.{fmt}"
    file_path = (user_dir / filename).resolve()
    file_path.write_bytes(optimized_bytes)

    return {
        "image_url": f"/api/uploads/files/{user_id}/{filename}",
        "storage_provider": "local_storage",
        "public_id": f"{user_id}/{filename}",
        "width": width,
        "height": height,
        "format": fmt,
        "bytes": len(optimized_bytes),
        "original_filename": safe_orig_name,
    }


async def upload_room_image(upload_file: UploadFile, user_id: uuid.UUID) -> dict:
    """Read, validate, optimize, and store an uploaded room image."""
    settings = get_settings()
    max_bytes = settings.MAX_IMAGE_UPLOAD_MB * 1024 * 1024

    raw_bytes = await upload_file.read(max_bytes + 1)
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Image exceeds the {settings.MAX_IMAGE_UPLOAD_MB} MB size limit.",
        )

    if upload_file.content_type and upload_file.content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported image type. Please upload a JPG, PNG, or WEBP photograph.",
        )

    return store_image_bytes(
        raw_bytes,
        user_id=user_id,
        original_filename=upload_file.filename or "room.jpg",
        cloudinary_subfolder="rooms",
    )


def resolve_local_upload_path(user_id: uuid.UUID, filename: str) -> Path:
    """Safely resolve a stored local room image path after validating filename format."""
    if not SAFE_FILENAME_RE.match(filename):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found.")

    upload_root = _get_local_upload_root()
    target = (upload_root / str(user_id) / filename).resolve()
    if upload_root not in target.parents or not target.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found.")

    return target


def delete_room_image(
    public_id: str,
    user_id: uuid.UUID,
    storage_provider: str | None = None,
) -> bool:
    """Delete an uploaded room image owned by the authenticated user."""
    settings = get_settings()
    clean_id = public_id.strip()
    expected_cloud_prefix = f"dreamspace/rooms/{user_id}/"
    expected_local_prefix = f"{user_id}/"

    if (
        storage_provider == "cloudinary"
        or clean_id.startswith(expected_cloud_prefix)
    ):
        if not clean_id.startswith(expected_cloud_prefix):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot delete an image you do not own.",
            )
        if not settings.cloudinary_connected:
            return False
        _configure_cloudinary()
        cloudinary.uploader.destroy(clean_id, resource_type="image")
        return True

    if not clean_id.startswith(expected_local_prefix):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete an image you do not own.",
        )

    filename = clean_id[len(expected_local_prefix) :]
    if not SAFE_FILENAME_RE.match(filename):
        return False

    upload_root = _get_local_upload_root()
    target = (upload_root / str(user_id) / filename).resolve()
    if upload_root in target.parents and target.is_file():
        target.unlink()
        return True
    return False
