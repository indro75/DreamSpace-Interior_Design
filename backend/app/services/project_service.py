from typing import Optional
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.favorite import Favorite
from app.models.project import Project
from app.schemas.project import (
    DesignVariationDTO,
    FavoriteToggleResponse,
    ProjectListResponse,
    ProjectResponse,
)


def _get_owned_project(db: Session, user_id: uuid.UUID, project_id: uuid.UUID) -> Project:
    stmt = (
        select(Project)
        .options(selectinload(Project.generated_designs))
        .where(Project.id == project_id)
    )
    project = db.execute(stmt).scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    if project.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this project.",
        )
    return project


def _serialize_project(project: Project, is_favorite: bool) -> ProjectResponse:
    sorted_designs = sorted(
        project.generated_designs,
        key=lambda d: d.created_at,
        reverse=True,
    )
    preferred_design = next(
        (d for d in sorted_designs if d.generation_status == "completed" and d.generated_image_url),
        sorted_designs[0] if sorted_designs else None,
    )

    return ProjectResponse(
        id=project.id,
        title=project.title,
        room_type=project.room_type,
        selected_style=project.selected_style,
        color_palette=project.color_palette,
        budget=project.budget,
        original_image_url=project.original_image_url,
        generated_image_url=preferred_design.generated_image_url if preferred_design else None,
        prompt=preferred_design.prompt if preferred_design else "",
        generation_status=preferred_design.generation_status if preferred_design else "pending",
        design_id=preferred_design.id if preferred_design else None,
        favorite=is_favorite,
        is_sample=False,
        variations=[DesignVariationDTO.model_validate(d) for d in sorted_designs],
        created_at=project.created_at,
    )


def list_user_projects(
    db: Session,
    user_id: uuid.UUID,
    search: Optional[str] = None,
    room_type: Optional[str] = None,
    style: Optional[str] = None,
    favorites_only: bool = False,
    sort: str = "newest",
) -> ProjectListResponse:
    """List projects owned by the user with filters, sorting, and favorite state."""
    fav_ids = set(
        db.execute(select(Favorite.project_id).where(Favorite.user_id == user_id))
        .scalars()
        .all()
    )

    stmt = (
        select(Project)
        .options(selectinload(Project.generated_designs))
        .where(Project.user_id == user_id)
    )

    if room_type and room_type != "All":
        stmt = stmt.where(Project.room_type == room_type)
    if style and style != "All":
        stmt = stmt.where(Project.selected_style == style)

    if sort == "oldest":
        stmt = stmt.order_by(Project.created_at.asc())
    else:
        stmt = stmt.order_by(Project.created_at.desc())

    rows = db.execute(stmt).scalars().all()

    q = (search or "").strip().lower()
    items: list[ProjectResponse] = []
    for proj in rows:
        is_fav = proj.id in fav_ids
        if favorites_only and not is_fav:
            continue
        if q and not (
            q in proj.title.lower()
            or q in proj.room_type.lower()
            or q in proj.selected_style.lower()
        ):
            continue
        items.append(_serialize_project(proj, is_fav))

    return ProjectListResponse(
        items=items,
        total=len(items),
        favorites_count=len(fav_ids),
    )


def get_user_project(
    db: Session, user_id: uuid.UUID, project_id: uuid.UUID
) -> ProjectResponse:
    project = _get_owned_project(db, user_id, project_id)
    is_fav = (
        db.execute(
            select(Favorite.id).where(
                Favorite.user_id == user_id,
                Favorite.project_id == project_id,
            )
        ).scalar_one_or_none()
        is not None
    )
    return _serialize_project(project, is_fav)


def rename_user_project(
    db: Session, user_id: uuid.UUID, project_id: uuid.UUID, new_title: str
) -> ProjectResponse:
    clean_title = new_title.strip()
    if not clean_title:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Project title cannot be empty.",
        )

    project = _get_owned_project(db, user_id, project_id)
    project.title = clean_title
    db.add(project)
    db.commit()
    db.refresh(project)
    return get_user_project(db, user_id, project_id)


def delete_user_project(db: Session, user_id: uuid.UUID, project_id: uuid.UUID) -> None:
    project = _get_owned_project(db, user_id, project_id)
    db.delete(project)
    db.commit()


def toggle_favorite(
    db: Session, user_id: uuid.UUID, project_id: uuid.UUID
) -> FavoriteToggleResponse:
    _get_owned_project(db, user_id, project_id)
    existing = db.execute(
        select(Favorite).where(
            Favorite.user_id == user_id,
            Favorite.project_id == project_id,
        )
    ).scalar_one_or_none()

    if existing:
        db.delete(existing)
        db.commit()
        return FavoriteToggleResponse(project_id=project_id, favorite=False)

    fav = Favorite(user_id=user_id, project_id=project_id)
    db.add(fav)
    db.commit()
    return FavoriteToggleResponse(project_id=project_id, favorite=True)


def remove_favorite(
    db: Session, user_id: uuid.UUID, project_id: uuid.UUID
) -> FavoriteToggleResponse:
    _get_owned_project(db, user_id, project_id)
    existing = db.execute(
        select(Favorite).where(
            Favorite.user_id == user_id,
            Favorite.project_id == project_id,
        )
    ).scalar_one_or_none()
    if existing:
        db.delete(existing)
        db.commit()
    return FavoriteToggleResponse(project_id=project_id, favorite=False)
