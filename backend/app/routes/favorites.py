import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.project import FavoriteToggleResponse, ProjectListResponse
from app.services import auth_service, project_service

router = APIRouter(prefix="/api/favorites", tags=["Favorites"])


@router.get("", response_model=ProjectListResponse)
def list_favorites(
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """List all favorited projects for the authenticated user."""
    return project_service.list_user_projects(
        db, current_user.id, favorites_only=True
    )


@router.post("/{project_id}", response_model=FavoriteToggleResponse)
def toggle_favorite(
    project_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Toggle favorite status for a project."""
    return project_service.toggle_favorite(db, current_user.id, project_id)


@router.delete("/{project_id}", response_model=FavoriteToggleResponse)
def remove_favorite(
    project_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a project from favorites."""
    return project_service.remove_favorite(db, current_user.id, project_id)
