import uuid

from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import FileResponse

from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.upload import ImageDeleteRequest, ImageUploadResponse
from app.services import auth_service, image_service

router = APIRouter(prefix="/api/uploads", tags=["Image Uploads"])


@router.post(
    "/image",
    response_model=ImageUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(auth_service.get_current_user),
):
    """Validate, optimize, and store an uploaded room photograph."""
    result = await image_service.upload_room_image(file, current_user.id)
    return ImageUploadResponse(**result)


@router.get("/files/{user_id}/{filename}")
def get_uploaded_file(user_id: uuid.UUID, filename: str):
    """Serve locally stored room photographs when local storage fallback is active."""
    file_path = image_service.resolve_local_upload_path(user_id, filename)
    return FileResponse(
        path=file_path,
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@router.delete("/image", response_model=MessageResponse)
def remove_uploaded_image(
    payload: ImageDeleteRequest,
    current_user: User = Depends(auth_service.get_current_user),
):
    """Remove an uploaded image owned by the signed-in user."""
    deleted = image_service.delete_room_image(
        payload.public_id,
        current_user.id,
        payload.storage_provider,
    )
    return MessageResponse(
        message="Image removed from storage." if deleted else "Image already removed."
    )
