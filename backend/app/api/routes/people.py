from fastapi import APIRouter

from app.api.deps import CurrentPerson
from app.api.errors import error_responses
from app.schemas.mappers import to_person_out
from app.schemas.person import PersonOut

router = APIRouter(prefix="/api", tags=["people"])


@router.get("/me", response_model=PersonOut, responses=error_responses(400))
def get_me(person: CurrentPerson) -> PersonOut:
    """Validate and normalize the caller's name. Nothing is stored (FR-001–FR-003)."""
    return to_person_out(person)
