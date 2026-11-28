from fastapi import APIRouter

from app.schemas.common import HealthOut

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthOut)
def health() -> HealthOut:
    """Liveness check for Render. Needs no person header and never touches the store."""
    return HealthOut()
