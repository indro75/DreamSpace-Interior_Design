import logging
from typing import Optional
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.models.conversation import Conversation
from app.models.message import Message
from app.schemas.assistant import (
    AssistantMessageDTO,
    ConversationListResponse,
    ConversationResponse,
    SendMessageResponse,
    StudioContextDTO,
)

logger = logging.getLogger("dreamspace.assistant")

INITIAL_GREETING = (
    "Welcome to DreamSpace AI Design Assistant. Ask about wall paint undertones, "
    "lighting warmth, space-expanding layouts, or BDT (৳) furniture estimates."
)


def _get_owned_conversation(
    db: Session, user_id: uuid.UUID, conversation_id: uuid.UUID
) -> Conversation:
    stmt = (
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.id == conversation_id)
    )
    conv = db.execute(stmt).scalar_one_or_none()
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )
    if conv.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this conversation.",
        )
    return conv


def _serialize_conversation(conv: Conversation) -> ConversationResponse:
    ordered_msgs = sorted(conv.messages, key=lambda m: m.created_at)
    return ConversationResponse(
        id=conv.id,
        title=conv.title,
        created_at=conv.created_at,
        messages=[AssistantMessageDTO.model_validate(m) for m in ordered_msgs],
    )


def list_conversations(db: Session, user_id: uuid.UUID) -> ConversationListResponse:
    """Return user's conversations with messages; seed an initial welcome thread if none exist."""
    stmt = (
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.created_at.desc())
    )
    rows = db.execute(stmt).scalars().all()

    if not rows:
        created = create_conversation(db, user_id, title="Design Consultation")
        return ConversationListResponse(items=[created], total=1)

    items = [_serialize_conversation(c) for c in rows]
    return ConversationListResponse(items=items, total=len(items))


def create_conversation(
    db: Session,
    user_id: uuid.UUID,
    title: Optional[str] = None,
    studio_context: Optional[StudioContextDTO] = None,
) -> ConversationResponse:
    clean_title = (title or "New Design Consultation").strip()[:160]
    conv = Conversation(user_id=user_id, title=clean_title)
    db.add(conv)
    db.flush()

    greeting = INITIAL_GREETING
    if studio_context and (studio_context.selected_style or studio_context.room_type):
        style = studio_context.selected_style or "Japandi"
        room = studio_context.room_type or "room"
        budget = (
            "flexible budget"
            if studio_context.no_budget_limit
            else (studio_context.budget or "৳75,000 – ৳2,00,000")
        )
        greeting = (
            f"Started a fresh consultation for your {style} {room.lower()} ({budget}). "
            "Ask about wall colors, lighting temperature, layout, or BDT (৳) furniture ideas."
        )

    welcome_msg = Message(
        conversation_id=conv.id,
        role="assistant",
        content=greeting,
    )
    db.add(welcome_msg)
    db.commit()
    db.refresh(conv)
    return _serialize_conversation(_get_owned_conversation(db, user_id, conv.id))


def get_conversation(
    db: Session, user_id: uuid.UUID, conversation_id: uuid.UUID
) -> ConversationResponse:
    conv = _get_owned_conversation(db, user_id, conversation_id)
    return _serialize_conversation(conv)


def delete_conversation(
    db: Session, user_id: uuid.UUID, conversation_id: uuid.UUID
) -> None:
    conv = _get_owned_conversation(db, user_id, conversation_id)
    db.delete(conv)
    db.commit()


def _build_fallback_reply(
    question: str, studio_context: Optional[StudioContextDTO]
) -> str:
    q = question.lower()
    room = (studio_context.room_type if studio_context and studio_context.room_type else "room")
    style = (
        studio_context.selected_style
        if studio_context and studio_context.selected_style
        else "Japandi"
    )
    budget = (
        "flexible budget"
        if studio_context and studio_context.no_budget_limit
        else (
            studio_context.budget
            if studio_context and studio_context.budget
            else "৳75,000 – ৳2,00,000"
        )
    )

    if "wall color" in q or "wooden furniture" in q:
        return (
            f"For wooden furniture in your {room.lower()}, warm undertone neutrals create the best harmony:\n\n"
            "• Warm Ivory Plaster (#F7F5F0): Brightens oak and teak without making timber look overly orange.\n"
            "• Soft Linen Beige (#EDEAE2): Ideal for medium walnut tones and cozy evening light.\n"
            "• Muted Sage Mist (#CFD6CA): Adds organic contrast against natural wood grain."
        )

    if "small bedroom" in q or "look bigger" in q or "spacious" in q:
        return (
            f"To visually expand a compact {room.lower()} in a {style} aesthetic:\n\n"
            "1. Use a low-profile platform bed to open up vertical wall height.\n"
            "2. Mount sheer linen curtains 6–8 inches above the window frame down to the floor.\n"
            "3. Choose wall sconces over wide bedside table lamps and keep walls and bedding within a calm warm-ivory palette."
        )

    if "lighting" in q and ("minimalist" in q or "best" in q):
        return (
            "Minimalist spaces rely on lighting warmth and soft diffusion rather than ornate fixtures:\n\n"
            "• Use 2700K–3000K warm LED bulbs for living areas and bedrooms.\n"
            "• Layer concealed ceiling cove lighting, a sculptural pendant, and a warm reading lamp.\n"
            "• Pick linen, rice paper, or frosted glass diffusers to avoid harsh glare."
        )

    if "affordable" in q or "budget" in q or "furniture" in q:
        return (
            f"Estimated BDT (৳) high-impact upgrades tailored around a {budget} plan:\n\n"
            "• Unbleached cotton sheer curtains: ~৳4,200 – ৳6,500 (estimated)\n"
            "• Handwoven jute or cotton dhurrie rug: ~৳5,500 – ৳9,500 (estimated)\n"
            "• Warm 2700K linen floor/table lamp: ~৳3,800 – ৳6,200 (estimated)\n"
            "• Kiln-dried mango or engineered timber side table: ~৳7,500 – ৳12,000 (estimated)\n\n"
            "Note: These are estimated local market ranges, not verified retailer quotes."
        )

    if "natural lighting" in q or "daylight" in q:
        return (
            "To improve natural daylight without remodeling windows:\n\n"
            "• Switch heavy curtains to dual-track sheer linen + blackout lining that stacks clear of the glass.\n"
            "• Place a thin oak-framed mirror perpendicular to your window to bounce daylight deeper into the room.\n"
            "• Use matte eggshell paint (#F7F5F0) so daylight diffuses softly without glossy glare."
        )

    return (
        f"For your {style} {room.lower()} (budget context: {budget}):\n\n"
        "• Keep structural focal lines clear around windows and doors.\n"
        "• Anchor the floor with a natural-fiber rug (jute or flatweave cotton) to soften tile or concrete.\n"
        "• Pair Warm Ivory walls (#F7F5F0) with a muted terracotta (#B78362) or sage (#899582) accent."
    )


def _generate_gemini_reply(
    history: list[Message],
    user_question: str,
    studio_context: Optional[StudioContextDTO],
) -> tuple[str, bool, Optional[str]]:
    settings = get_settings()
    if not settings.gemini_enhancer_connected:
        return _build_fallback_reply(user_question, studio_context), False, None

    try:
        from google import genai
    except ImportError:  # pragma: no cover
        return _build_fallback_reply(user_question, studio_context), False, None

    room = (studio_context.room_type if studio_context and studio_context.room_type else "Bedroom")
    style = (
        studio_context.selected_style
        if studio_context and studio_context.selected_style
        else "Japandi"
    )
    budget = (
        "No fixed budget limit"
        if studio_context and studio_context.no_budget_limit
        else (
            studio_context.budget
            if studio_context and studio_context.budget
            else "৳75,000 – ৳2,00,000"
        )
    )

    system_instruction = (
        "You are DreamSpace's editorial interior design assistant. "
        "Provide concise, practical, refined advice on room layout, wall paint colors, "
        "natural and artificial lighting, materials, and furniture pairings. "
        "When mentioning prices in Bangladeshi Taka (BDT / ৳), explicitly label them as "
        "estimated market ranges (never verified vendor quotes). "
        f"Active studio context — Room: {room}, Style: {style}, Budget: {budget}."
    )

    recent = history[-8:]
    transcript = "\n".join(
        f"{'Client' if m.role == 'user' else 'Assistant'}: {m.content}" for m in recent
    )
    prompt_input = (
        f"Conversation so far:\n{transcript}\n\n"
        f"Client: {user_question}\n"
        "Respond directly as the Assistant with clear, actionable guidance."
    )

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY.strip())
        interaction = client.interactions.create(
            model=settings.GEMINI_TEXT_MODEL,
            system_instruction=system_instruction,
            input=prompt_input,
            store=False,
        )
        reply = (interaction.output_text or "").strip()
        if reply:
            return reply, True, settings.GEMINI_TEXT_MODEL
    except Exception as exc:
        logger.warning("Gemini assistant fallback triggered: %s", exc)

    return _build_fallback_reply(user_question, studio_context), False, None


def send_message(
    db: Session,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID,
    content: str,
    studio_context: Optional[StudioContextDTO] = None,
) -> SendMessageResponse:
    """Persist user message, generate Gemini or fallback reply, and persist assistant message."""
    clean_content = content.strip()
    if not clean_content:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Message content cannot be empty.",
        )

    conv = _get_owned_conversation(db, user_id, conversation_id)
    ordered_history = sorted(conv.messages, key=lambda m: m.created_at)

    user_msg = Message(
        conversation_id=conv.id,
        role="user",
        content=clean_content,
    )
    db.add(user_msg)

    has_prior_user_msgs = any(m.role == "user" for m in ordered_history)
    if not has_prior_user_msgs:
        conv.title = clean_content[:42] + ("..." if len(clean_content) > 42 else "")
        db.add(conv)

    reply_text, used_gemini, model_name = _generate_gemini_reply(
        ordered_history, clean_content, studio_context
    )

    assistant_msg = Message(
        conversation_id=conv.id,
        role="assistant",
        content=reply_text,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    db.refresh(conv)

    return SendMessageResponse(
        conversation_id=conv.id,
        title=conv.title,
        user_message=AssistantMessageDTO.model_validate(user_msg),
        assistant_message=AssistantMessageDTO.model_validate(assistant_msg),
        used_gemini=used_gemini,
        model=model_name,
    )
