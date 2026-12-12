import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.assistant import (
    ConversationCreateRequest,
    ConversationListResponse,
    ConversationResponse,
    SendMessageRequest,
    SendMessageResponse,
)
from app.schemas.auth import MessageResponse
from app.services import assistant_service, auth_service

router = APIRouter(prefix="/api/assistant", tags=["AI Design Assistant"])


@router.get("/conversations", response_model=ConversationListResponse)
def list_conversations(
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """List persisted AI assistant conversations for the authenticated user."""
    return assistant_service.list_conversations(db, current_user.id)


@router.post(
    "/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    payload: ConversationCreateRequest,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Start a new persisted AI assistant conversation."""
    return assistant_service.create_conversation(
        db,
        current_user.id,
        title=payload.title,
        studio_context=payload.studio_context,
    )


@router.get("/conversations/{conversation_id}", response_model=ConversationResponse)
def get_conversation(
    conversation_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch a single conversation and its full message history."""
    return assistant_service.get_conversation(db, current_user.id, conversation_id)


@router.delete("/conversations/{conversation_id}", response_model=MessageResponse)
def delete_conversation(
    conversation_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a conversation owned by the authenticated user."""
    assistant_service.delete_conversation(db, current_user.id, conversation_id)
    return MessageResponse(message="Conversation deleted.")


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=SendMessageResponse,
)
def post_message(
    conversation_id: uuid.UUID,
    payload: SendMessageRequest,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Send a question to the AI Design Assistant and persist both turns."""
    return assistant_service.send_message(
        db,
        current_user.id,
        conversation_id,
        content=payload.content,
        studio_context=payload.studio_context,
    )
