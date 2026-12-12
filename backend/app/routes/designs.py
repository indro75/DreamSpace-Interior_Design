import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database import SessionLocal, get_db
from app.models.generated_design import GeneratedDesign
from app.models.project import Project
from app.models.user import User
from app.schemas.design import (
    DesignGenerationResponse,
    EnhancePromptRequest,
    EnhancePromptResponse,
    GenerateDesignRequest,
    GenerateVariationRequest,
)
from app.services import ai_service, auth_service

router = APIRouter(prefix="/api/designs", tags=["AI Design Generation"])


def _build_design_response(project: Project, design: GeneratedDesign) -> DesignGenerationResponse:
    return DesignGenerationResponse(
        design_id=design.id,
        project_id=project.id,
        title=project.title,
        room_type=project.room_type,
        selected_style=project.selected_style,
        color_palette=project.color_palette,
        budget=project.budget,
        original_image_url=project.original_image_url,
        generated_image_url=design.generated_image_url,
        prompt=design.prompt,
        generation_status=design.generation_status,
        error_message=design.error_message,
        created_at=design.created_at,
    )


@router.post("/enhance-prompt", response_model=EnhancePromptResponse)
def enhance_prompt(
    payload: EnhancePromptRequest,
    current_user: User = Depends(auth_service.get_current_user),
):
    """Enhance an interior redesign prompt using Gemini Vision (or deterministic fallback)."""
    prefs = payload.model_dump()
    source_bytes = None
    if payload.image_url:
        try:
            source_bytes = ai_service.load_source_image_bytes(
                payload.image_url, current_user.id
            )
        except HTTPException:
            source_bytes = None

    prompt_text, used_gemini, model_name, note = ai_service.enhance_prompt_with_gemini(
        prefs, source_image_bytes=source_bytes
    )
    return EnhancePromptResponse(
        prompt=prompt_text,
        used_gemini=used_gemini,
        model=model_name,
        note=note,
    )


@router.post(
    "/generate",
    response_model=DesignGenerationResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def generate_design(
    payload: GenerateDesignRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Create a design project and queue asynchronous AI image-to-image transformation."""
    settings = get_settings()
    prefs = payload.model_dump()
    compiled_prompt = ai_service.compile_base_prompt(prefs)

    if not settings.ai_provider_connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI image generation provider is not connected yet.",
        )

    # Validate source ownership/reachability synchronously before queuing background work
    ai_service.load_source_image_bytes(payload.original_image_url, current_user.id)

    budget_label = (
        "Explore without a budget"
        if payload.no_budget_limit
        else (payload.budget or "৳75,000 – ৳2,00,000")
    )
    project_title = (
        payload.title.strip()
        if payload.title and payload.title.strip()
        else f"{payload.selected_style} {payload.room_type} Redesign"
    )

    project = Project(
        user_id=current_user.id,
        title=project_title,
        room_type=payload.room_type,
        selected_style=payload.selected_style,
        color_palette=payload.color_palette,
        budget=budget_label,
        original_image_url=payload.original_image_url,
    )
    db.add(project)
    db.flush()

    design = GeneratedDesign(
        project_id=project.id,
        prompt=compiled_prompt,
        generation_status="pending",
    )
    db.add(design)
    db.commit()
    db.refresh(project)
    db.refresh(design)

    background_tasks.add_task(
        ai_service.run_design_generation_job,
        design.id,
        prefs,
        SessionLocal,
    )

    return _build_design_response(project, design)


@router.get("/{design_id}/status", response_model=DesignGenerationResponse)
def get_design_status(
    design_id: uuid.UUID,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Poll asynchronous generation state (pending, processing, completed, failed)."""
    design = db.get(GeneratedDesign, design_id)
    if not design:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Design generation record not found.",
        )
    project = db.get(Project, design.project_id)
    if not project or project.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this design.",
        )
    return _build_design_response(project, design)


@router.post(
    "/{project_id}/variations",
    response_model=DesignGenerationResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def generate_design_variation(
    project_id: uuid.UUID,
    payload: GenerateVariationRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
):
    """Queue a fresh AI variation for an existing project owned by the user."""
    settings = get_settings()
    if not settings.ai_provider_connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI image generation provider is not connected yet.",
        )

    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    if project.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to create variations for this project.",
        )

    style = (payload.selected_style or project.selected_style).strip()
    prefs = {
        "room_type": project.room_type,
        "selected_style": style,
        "color_palette": project.color_palette,
        "budget": project.budget,
        "no_budget_limit": project.budget == "Explore without a budget",
        "additional_instructions": payload.additional_instructions or "",
    }
    compiled_prompt = ai_service.compile_base_prompt(prefs)

    design = GeneratedDesign(
        project_id=project.id,
        prompt=compiled_prompt,
        generation_status="pending",
    )
    db.add(design)
    db.commit()
    db.refresh(design)

    background_tasks.add_task(
        ai_service.run_design_generation_job,
        design.id,
        prefs,
        SessionLocal,
    )

    return _build_design_response(project, design)
