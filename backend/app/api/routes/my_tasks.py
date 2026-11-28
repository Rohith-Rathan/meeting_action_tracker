from fastapi import APIRouter

from app.api.deps import CurrentPerson, TaskServiceDep
from app.api.errors import error_responses
from app.schemas.mappers import to_my_task_item
from app.schemas.task import MyTaskItem

router = APIRouter(prefix="/api/me", tags=["my tasks"])


@router.get("/tasks", response_model=list[MyTaskItem], responses=error_responses(400))
def list_my_tasks(person: CurrentPerson, service: TaskServiceDep) -> list[MyTaskItem]:
    """Only tasks assigned to the caller, across all meetings (FR-025)."""
    return [to_my_task_item(view) for view in service.list_for_person(person)]
