from datetime import datetime
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field


class StudioContextDTO(BaseModel):
    room_type: Optional[str] = None
    selected_style: Optional[str] = None
    budget: Optional[str] = None
    no_budget_limit: bool = False


class AssistantMessageDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    conversation_id: uuid.UUID
    role: str
    content: str
    created_at: datetime


class ConversationResponse(BaseModel):
    id: uuid.UUID
    title: str
    created_at: datetime
    messages: List[AssistantMessageDTO] = Field(default_factory=list)


class ConversationListResponse(BaseModel):
    items: List[ConversationResponse]
    total: int


class ConversationCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=160)
    studio_context: Optional[StudioContextDTO] = None


class SendMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=3000)
    studio_context: Optional[StudioContextDTO] = None


class SendMessageResponse(BaseModel):
    conversation_id: uuid.UUID
    title: str
    user_message: AssistantMessageDTO
    assistant_message: AssistantMessageDTO
    used_gemini: bool
    model: Optional[str] = None
