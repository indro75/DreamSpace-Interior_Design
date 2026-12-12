from datetime import datetime
from typing import Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field


class DesignPreferencesBase(BaseModel):
    room_type: str = Field(..., min_length=2, max_length=60)
    selected_style: str = Field(..., min_length=2, max_length=60)
    color_palette: Optional[str] = Field(default="Warm Ivory & Clay", max_length=80)
    wall_finish: Optional[str] = Field(default="Warm Ivory Plaster", max_length=80)
    floor_preference: Optional[str] = Field(default="Natural Oak Plank", max_length=80)
    furniture_preference: Optional[str] = Field(
        default="Low-Profile Solid Timber", max_length=80
    )
    lighting_atmosphere: Optional[str] = Field(
        default="Warm Layered Ambient (2700K)", max_length=80
    )
    decoration_preference: Optional[str] = Field(
        default="Minimalist Ceramics & Vessels", max_length=80
    )
    budget: Optional[str] = Field(default="৳75,000 – ৳2,00,000", max_length=80)
    no_budget_limit: bool = False
    additional_instructions: str = Field(default="", max_length=1200)


class EnhancePromptRequest(DesignPreferencesBase):
    image_url: Optional[str] = None


class EnhancePromptResponse(BaseModel):
    prompt: str
    used_gemini: bool
    model: Optional[str] = None
    note: Optional[str] = None


class GenerateDesignRequest(DesignPreferencesBase):
    title: Optional[str] = Field(default=None, max_length=160)
    original_image_url: str = Field(..., min_length=1)


class GenerateVariationRequest(BaseModel):
    additional_instructions: Optional[str] = Field(default="", max_length=1200)
    selected_style: Optional[str] = Field(default=None, max_length=60)


class DesignGenerationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    design_id: uuid.UUID
    project_id: uuid.UUID
    title: str
    room_type: str
    selected_style: str
    color_palette: Optional[str] = None
    budget: Optional[str] = None
    original_image_url: str
    generated_image_url: Optional[str] = None
    prompt: str
    generation_status: str
    error_message: Optional[str] = None
    created_at: datetime
