from fastapi import APIRouter, Response

from app.api.deps import CurrentPerson, TaskServiceDep
from app.api.errors import error_responses
from app.schemas.mappers import to_task_out
from app.schemas.task import TaskCreate, TaskOut, TaskStatusUpdate, TaskUpdate

router = APIRouter(prefix="/api", tags=["tasks"])


@router.post(
    "/meetings/{meeting_id}/tasks",
    status_code=201,
    response_model=TaskOut,
    responses=error_responses(400, 403, 404, 422),
)
def create_task(
    meeting_id: str, body: TaskCreate, person: CurrentPerson, service: TaskServiceDep
) -> TaskOut:
    """Creator only. New tasks start as `todo`; the assignee must be an attendee."""
    task = service.create(person, meeting_id, body.title, body.assignee)
    return to_task_out(task, person)


@router.patch(
    "/tasks/{task_id}",
    response_model=TaskOut,
    responses=error_responses(400, 403, 404, 422),
)
def update_task(
    task_id: str, body: TaskUpdate, person: CurrentPerson, service: TaskServiceDep
) -> TaskOut:
    """Creator only. Change the title and/or reassign to another attendee."""
    task = service.update(person, task_id, title=body.title, assignee=body.assignee)
    return to_task_out(task, person)


@router.delete(
    "/tasks/{task_id}",
    status_code=204,
    response_class=Response,
    responses=error_responses(400, 403, 404),
)
def delete_task(task_id: str, person: CurrentPerson, service: TaskServiceDep) -> Response:
    """Creator only."""
    service.delete(person, task_id)
    return Response(status_code=204)


@router.put(
    "/tasks/{task_id}/status",
    response_model=TaskOut,
    responses=error_responses(400, 403, 404, 422),
)
def set_task_status(
    task_id: str, body: TaskStatusUpdate, person: CurrentPerson, service: TaskServiceDep
) -> TaskOut:
    """Assignee only (even the meeting creator can't change someone else's status)."""
    task = service.set_status(person, task_id, body.status)
    return to_task_out(task, person)
