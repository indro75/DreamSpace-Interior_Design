from datetime import datetime
from typing import Optional
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserResponse(BaseModel):
    """Public user profile returned by authentication and profile endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: EmailStr
    location: Optional[str] = None
    default_style: str
    default_budget: str
    created_at: datetime


class UserProfileUpdateRequest(BaseModel):
    """Fields allowed when updating the signed-in user's profile."""

    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    email: Optional[EmailStr] = None
    location: Optional[str] = Field(default=None, max_length=120)
    default_style: Optional[str] = Field(default=None, min_length=2, max_length=60)
    default_budget: Optional[str] = Field(default=None, min_length=2, max_length=80)
