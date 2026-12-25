from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/chat")
async def assistant_deferred_notice() -> None:
    """
    Placeholder route intentionally disabled in Phase 2.
    AI Health Guide requests are currently handled by the Next.js server route
    (`web/src/app/api/assistant/route.ts`) using server-side GEMINI_API_KEY.
    """
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="FastAPI AI assistant endpoint is deferred past Phase 2.",
    )
