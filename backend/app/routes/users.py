from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserProfileUpdateRequest, UserResponse
from app.services import auth_service

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
def get_my_profile(current_user: User = Depends(auth_service.get_current_user)):
    """Retrieve profile details and preferences for the signed-in user."""
    return current_user


@router.patch("/me", response_model=UserResponse)
def update_my_profile(
    payload: UserProfileUpdateRequest,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Update profile name, email, location, and default studio preferences."""
    return auth_service.update_user_profile(db, current_user, payload)
