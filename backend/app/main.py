from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.database import Base, engine
import app.models  # noqa: F401 - register all ORM models on Base.metadata
from app.routes import assistant, auth, designs, favorites, health, projects, uploads, users

logger = logging.getLogger("dreamspace")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure SQLAlchemy tables exist when database is reachable at startup."""
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as exc:  # pragma: no cover - startup resilience if DB offline
        logger.warning("Skipping automatic table creation on startup: %s", exc)
    yield


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.APP_NAME,
        version="0.2.0",
        description="DreamSpace AI-Powered Interior Design Studio REST API",
        lifespan=lifespan,
    )

    app.add_middleware(GZipMiddleware, minimum_size=500)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        return response

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ):
        first_error = exc.errors()[0] if exc.errors() else None
        message = (
            first_error.get("msg", "Invalid request input.")
            if first_error
            else "Invalid request input."
        )
        return JSONResponse(
            status_code=422,
            content={"detail": message, "errors": exc.errors()},
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail},
            headers=exc.headers,
        )

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(users.router)
    app.include_router(uploads.router)
    app.include_router(designs.router)
    app.include_router(projects.router)
    app.include_router(favorites.router)
    app.include_router(assistant.router)

    @app.get("/")
    def root():
        return {
            "service": settings.APP_NAME,
            "docs": "/docs",
            "health": "/api/health",
        }

    return app


app = create_app()
