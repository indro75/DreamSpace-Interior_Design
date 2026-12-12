import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import Uuid

from app.database import Base


class Project(Base):
    """Interior redesign project owned by a user."""

    __tablename__ = "projects"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    room_type: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    selected_style: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    color_palette: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    budget: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    original_image_url: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True, nullable=False
    )

    user = relationship("User", back_populates="projects")
    generated_designs = relationship(
        "GeneratedDesign", back_populates="project", cascade="all, delete-orphan"
    )
    favorites = relationship("Favorite", back_populates="project", cascade="all, delete-orphan")
