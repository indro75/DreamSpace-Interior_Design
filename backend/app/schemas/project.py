from datetime import datetime
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field


class DesignVariationDTO(BaseModel):
    """Single generated design record inside a project."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    generated_image_url: Optional[str] = None
    prompt: str
    generation_status: str
    error_message: Optional[str] = None
    created_at: datetime


class ProjectResponse(BaseModel):
    """Project detail including latest generated design, variations, and favorite flag."""

    id: uuid.UUID
    title: str
    room_type: str
    selected_style: str
    color_palette: Optional[str] = None
    budget: Optional[str] = None
    original_image_url: str
    generated_image_url: Optional[str] = None
    prompt: str = ""
    generation_status: str = "pending"
    design_id: Optional[uuid.UUID] = None
    favorite: bool = False
    is_sample: bool = False
    variations: List[DesignVariationDTO] = Field(default_factory=list)
    created_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    total: int
    favorites_count: int


class ProjectRenameRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)


class FavoriteToggleResponse(BaseModel):
    project_id: uuid.UUID
    favorite: bool
