from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import get_settings

router = APIRouter(prefix="/assistant", tags=["assistant"])


class AssistantRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)


@router.post("")
async def ask_health_assistant(payload: AssistantRequest):
    settings = get_settings()
    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured in backend/.env.",
        )
    return {
        "note": "Invoke google-genai Interactions API server-side with system_instruction safety guardrails.",
        "question_length": len(payload.question),
    }
