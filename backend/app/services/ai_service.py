from abc import ABC, abstractmethod
import base64
import ipaddress
import logging
import re
import socket
from urllib.parse import quote, urlparse
import uuid

from fastapi import HTTPException, status
import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database import SessionLocal
from app.models.generated_design import GeneratedDesign
from app.models.project import Project
from app.services import image_service

logger = logging.getLogger("dreamspace.ai")

LOCAL_UPLOAD_URL_RE = re.compile(
    r"^/api/uploads/files/([a-f0-9-]{36})/([a-f0-9-]{36}\.jpg)$"
)


def get_ai_provider_status() -> dict:
    """Report AI image-to-image provider and Gemini prompt enhancer availability."""
    settings = get_settings()
    provider = settings.AI_PROVIDER.strip().lower() or None
    connected = settings.ai_provider_connected

    if connected:
        reason = f"Image provider '{provider}' is configured and ready."
    elif provider:
        reason = f"AI_PROVIDER='{provider}' is set, but its API key is missing."
    else:
        reason = (
            "No image-to-image AI provider is configured yet. "
            "Set AI_PROVIDER=pollinations and AI_API_KEY in backend/.env."
        )

    return {
        "connected": connected,
        "provider": provider if connected else None,
        "model": settings.POLLINATIONS_MODEL if connected and provider == "pollinations" else None,
        "prompt_enhancer_connected": settings.gemini_enhancer_connected,
        "prompt_enhancer_model": (
            settings.GEMINI_TEXT_MODEL if settings.gemini_enhancer_connected else None
        ),
        "reason": reason,
    }


def compile_base_prompt(preferences: dict) -> str:
    """Build deterministic architectural-preservation prompt from studio preferences."""
    room_type = preferences.get("room_type") or "Bedroom"
    selected_style = preferences.get("selected_style") or "Japandi"
    color_palette = preferences.get("color_palette") or "Warm Ivory & Clay"
    wall_finish = preferences.get("wall_finish") or "Warm Ivory Plaster"
    floor_preference = preferences.get("floor_preference") or "Natural Oak Plank"
    furniture_preference = (
        preferences.get("furniture_preference") or "Low-Profile Solid Timber"
    )
    lighting_atmosphere = (
        preferences.get("lighting_atmosphere") or "Warm Layered Ambient (2700K)"
    )
    decoration_preference = (
        preferences.get("decoration_preference") or "Minimalist Ceramics & Vessels"
    )
    no_budget_limit = bool(preferences.get("no_budget_limit"))
    budget = preferences.get("budget") or "৳75,000 – ৳2,00,000"
    instructions = (preferences.get("additional_instructions") or "").strip()

    budget_clause = (
        "Explore design finishes without a fixed budget cap."
        if no_budget_limit
        else f"Align furnishings and materials realistically with a {budget} (BDT) budget tier."
    )
    user_clause = f" Additional client notes: {instructions}" if instructions else ""

    return (
        f"Photorealistic editorial interior design transformation of this exact {room_type} "
        f"in {selected_style} style. Strictly preserve the original room architecture, "
        f"camera perspective, window frames, door locations, ceiling height, and room proportions. "
        f"Update wall surfaces to {wall_finish}, flooring to {floor_preference}, furnishings to "
        f"{furniture_preference}, lighting to {lighting_atmosphere}, and accents to "
        f"{decoration_preference} using a cohesive {color_palette} palette. "
        f"{budget_clause}{user_clause}"
    )


def _assert_safe_public_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid source image URL.",
        )

    hostname = parsed.hostname
    try:
        resolved = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not resolve source image hostname.",
        ) from exc

    for entry in resolved:
        ip_str = entry[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_reserved
            or ip_obj.is_multicast
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Source image URL points to a disallowed internal network address.",
            )


def load_source_image_bytes(image_url: str, owner_user_id: uuid.UUID) -> bytes:
    """Load source room photograph from owned local storage or validated HTTPS URL."""
    clean_url = image_url.strip()
    local_match = LOCAL_UPLOAD_URL_RE.match(clean_url)
    if local_match:
        url_user_id = uuid.UUID(local_match.group(1))
        filename = local_match.group(2)
        if url_user_id != owner_user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot generate designs from another user's uploaded photo.",
            )
        path = image_service.resolve_local_upload_path(url_user_id, filename)
        return path.read_bytes()

    _assert_safe_public_url(clean_url)
    settings = get_settings()
    max_bytes = settings.MAX_IMAGE_UPLOAD_MB * 1024 * 1024

    try:
        response = httpx.get(clean_url, timeout=20.0, follow_redirects=True)
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not download the source room photograph.",
        ) from exc

    if len(response.content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Source image exceeds maximum size limit.",
        )
    return response.content


def enhance_prompt_with_gemini(
    preferences: dict,
    source_image_bytes: bytes | None = None,
) -> tuple[str, bool, str | None, str | None]:
    """Use Google Gemini (free tier text/vision) to tailor prompt to the room photo."""
    base_prompt = compile_base_prompt(preferences)
    settings = get_settings()

    if not settings.gemini_enhancer_connected:
        return (
            base_prompt,
            False,
            None,
            "GEMINI_API_KEY not configured; using deterministic architectural prompt.",
        )

    try:
        from google import genai
    except ImportError:  # pragma: no cover
        return base_prompt, False, None, "google-genai SDK is unavailable."

    instruction = (
        "You are an architectural interior designer writing an image-to-image editing prompt. "
        "Keep the output concise (under 110 words), single paragraph, no markdown or bullet points. "
        "Preserve the exact camera angle, room geometry, window frames, doors, and ceiling lines "
        "from the room photo while applying these client preferences:\n"
        f"{base_prompt}"
    )

    input_payload: str | list[dict]
    if source_image_bytes:
        encoded = base64.b64encode(source_image_bytes).decode("utf-8")
        input_payload = [
            {"type": "text", "text": instruction},
            {"type": "image", "data": encoded, "mime_type": "image/jpeg"},
        ]
    else:
        input_payload = instruction

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY.strip())
        interaction = client.interactions.create(
            model=settings.GEMINI_TEXT_MODEL,
            input=input_payload,
            store=False,
        )
        enhanced = (interaction.output_text or "").strip()
        if enhanced:
            return enhanced, True, settings.GEMINI_TEXT_MODEL, None
    except Exception as exc:
        logger.warning("Gemini prompt enhancement fell back to base prompt: %s", exc)
        return (
            base_prompt,
            False,
            settings.GEMINI_TEXT_MODEL,
            "Gemini prompt enhancement unavailable; used deterministic prompt.",
        )

    return base_prompt, False, settings.GEMINI_TEXT_MODEL, None


class BaseImageProvider(ABC):
    """Abstract interface for configurable image-to-image generation providers."""

    @abstractmethod
    def generate(
        self,
        prompt: str,
        source_image_bytes: bytes,
        source_image_url: str,
    ) -> bytes:
        """Transform source_image_bytes guided by prompt and return output image bytes."""


class PollinationsImageProvider(BaseImageProvider):
    """Pollinations AI image-to-image adapter (gen.pollinations.ai)."""

    def generate(
        self,
        prompt: str,
        source_image_bytes: bytes,
        source_image_url: str,
    ) -> bytes:
        settings = get_settings()
        api_key = settings.active_ai_api_key
        base_url = settings.POLLINATIONS_BASE_URL.rstrip("/")
        model = settings.POLLINATIONS_MODEL.strip() or "kontext"

        headers = {"Authorization": f"Bearer {api_key}"}

        # 1. Primary: OpenAI-compatible multipart image edit endpoint (supports local uploads + URLs)
        edit_url = f"{base_url}/v1/images/edits"
        resp = httpx.post(
            edit_url,
            headers=headers,
            data={
                "model": model,
                "prompt": prompt,
                "response_format": "b64_json",
            },
            files={"image": ("room.jpg", source_image_bytes, "image/jpeg")},
            timeout=90.0,
        )

        # 2. Fallback: URL-based GET endpoint when source image is already a public HTTPS URL
        if resp.status_code in (404, 405) and source_image_url.startswith("https://"):
            encoded_prompt = quote(prompt, safe="")
            encoded_img = quote(source_image_url, safe="")
            get_url = (
                f"{base_url}/image/{encoded_prompt}"
                f"?model={quote(model)}&image={encoded_img}"
            )
            get_resp = httpx.get(
                get_url,
                headers=headers,
                timeout=90.0,
                follow_redirects=True,
            )
            if get_resp.status_code >= 400:
                raise RuntimeError(
                    f"Pollinations returned HTTP {get_resp.status_code}: {get_resp.text[:240]}"
                )
            if not get_resp.content:
                raise RuntimeError("Pollinations returned an empty image payload.")
            return get_resp.content

        if resp.status_code >= 400:
            raise RuntimeError(
                f"Pollinations returned HTTP {resp.status_code}: {resp.text[:240]}"
            )

        content_type = resp.headers.get("content-type", "")
        if content_type.startswith("image/"):
            return resp.content

        payload = resp.json()
        data_items = payload.get("data") or []
        if not data_items:
            raise RuntimeError("Pollinations response did not include generated image data.")

        first = data_items[0]
        if first.get("b64_json"):
            return base64.b64decode(first["b64_json"])

        if first.get("url"):
            dl = httpx.get(first["url"], timeout=30.0, follow_redirects=True)
            dl.raise_for_status()
            return dl.content

        raise RuntimeError("Pollinations response lacked both b64_json and url fields.")


def get_image_provider() -> BaseImageProvider:
    """Resolve active image-to-image provider from environment configuration."""
    settings = get_settings()
    if not settings.ai_provider_connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI image generation provider is not connected yet.",
        )

    provider_name = settings.AI_PROVIDER.strip().lower()
    if provider_name == "pollinations":
        return PollinationsImageProvider()

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=f"Unsupported AI_PROVIDER '{provider_name}'.",
    )


def run_design_generation_job(
    design_id: uuid.UUID,
    preferences: dict,
    session_factory=SessionLocal,
) -> None:
    """Background worker executing prompt enhancement, image generation, and persistence."""
    db: Session = session_factory()
    try:
        design = db.get(GeneratedDesign, design_id)
        if not design:
            return
        project = db.get(Project, design.project_id)
        if not project:
            design.generation_status = "failed"
            design.error_message = "Associated project was not found."
            db.commit()
            return

        design.generation_status = "processing"
        design.error_message = None
        db.commit()

        source_bytes = load_source_image_bytes(project.original_image_url, project.user_id)
        enhanced_prompt, _used_gemini, _model, _note = enhance_prompt_with_gemini(
            preferences, source_image_bytes=source_bytes
        )
        design.prompt = enhanced_prompt
        db.commit()

        provider = get_image_provider()
        generated_bytes = provider.generate(
            prompt=enhanced_prompt,
            source_image_bytes=source_bytes,
            source_image_url=project.original_image_url,
        )

        stored = image_service.store_image_bytes(
            generated_bytes,
            user_id=project.user_id,
            original_filename=f"{project.selected_style.lower()}-design.jpg",
            cloudinary_subfolder="designs",
        )

        design.generated_image_url = stored["image_url"]
        design.generation_status = "completed"
        db.commit()
    except Exception as exc:
        logger.exception("Design generation failed for %s", design_id)
        design = db.get(GeneratedDesign, design_id)
        if design:
            detail = getattr(exc, "detail", None) or str(exc) or "AI generation failed."
            design.generation_status = "failed"
            design.error_message = str(detail)[:500]
            db.commit()
    finally:
        db.close()
