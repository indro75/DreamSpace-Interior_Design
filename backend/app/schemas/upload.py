from typing import Optional

from pydantic import BaseModel


class ImageUploadResponse(BaseModel):
    """Metadata returned after validating, optimizing, and storing a room image."""

    image_url: str
    storage_provider: str
    public_id: str
    width: int
    height: int
    format: str
    bytes: int
    original_filename: str


class ImageDeleteRequest(BaseModel):
    """Request payload to remove a previously uploaded room image."""

    public_id: str
    storage_provider: Optional[str] = None
