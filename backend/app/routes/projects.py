from typing import Optional
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.project import (
    FavoriteToggleResponse,
    ProjectListResponse,
    ProjectRenameRequest,
    ProjectResponse,
)
from app.services import auth_service, project_service

router = APIRouter(prefix="/api/projects", tags=["Projects"])


@router.get("", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    room_type: Optional[str] = Query(default=None),
    style: Optional[str] = Query(default=None),
    favorites_only: bool = Query(default=False),
    sort: str = Query(default="newest"),
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """List saved projects owned by the authenticated user."""
    return project_service.list_user_projects(
        db,
        current_user.id,
        search=search,
        room_type=room_type,
        style=style,
        favorites_only=favorites_only,
        sort=sort,
    )


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch a single project and its design variations."""
    return project_service.get_user_project(db, current_user.id, project_id)


@router.patch("/{project_id}", response_model=ProjectResponse)
def rename_project(
    project_id: uuid.UUID,
    payload: ProjectRenameRequest,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Rename an existing project owned by the authenticated user."""
    return project_service.rename_user_project(
        db, current_user.id, project_id, payload.title
    )


@router.delete("/{project_id}", response_model=MessageResponse)
def delete_project(
    project_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a project and all its associated generated designs."""
    project_service.delete_user_project(db, current_user.id, project_id)
    return MessageResponse(message="Project deleted.")


@router.post("/{project_id}/favorite", response_model=FavoriteToggleResponse)
def toggle_project_favorite(
    project_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Toggle favorite status for a project."""
    return project_service.toggle_favorite(db, current_user.id, project_id)
