from fastapi import APIRouter

from app.core.config import get_settings
from app.database import check_database_connection
from app.services.ai_service import get_ai_provider_status
from app.services.image_service import get_image_storage_status

router = APIRouter(prefix="/api/health", tags=["Health"])


@router.get("")
def system_health():
    """Report overall API, PostgreSQL database, storage, and AI provider readiness."""
    settings = get_settings()
    db_ok, db_detail = check_database_connection()
    return {
        "status": "ok" if db_ok else "degraded",
        "app": settings.APP_NAME,
        "phase": "phase_6_production_ready",
        "database": {
            "connected": db_ok,
            "detail": "connected" if db_ok else "unavailable",
            **({"error": db_detail} if settings.DEBUG and not db_ok else {}),
        },
        "storage": get_image_storage_status(),
        "ai": get_ai_provider_status(),
    }


@router.get("/ai")
def ai_health():
    """Report AI image provider availability."""
    return get_ai_provider_status()
