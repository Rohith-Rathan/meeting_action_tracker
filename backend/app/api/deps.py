"""Request-scoped dependencies: the store, the acting person, and services (research R1)."""

from __future__ import annotations

from typing import Annotated
from urllib.parse import unquote

from fastapi import Depends, Header, Request

from app.models.domain import Person
from app.models.names import to_person
from app.services.exceptions import InvalidPerson
from app.services.meeting_service import MeetingService
from app.services.task_service import TaskService
from app.store.memory_store import InMemoryStore

PERSON_HEADER = "X-Person-Name"


def get_store(request: Request) -> InMemoryStore:
    return request.app.state.store


def get_current_person(
    x_person_name: Annotated[str | None, Header(alias=PERSON_HEADER)] = None,
) -> Person:
    """Resolve the URI-encoded X-Person-Name header into a Person (rule B1).

    This is identification, not authentication: the API trusts whatever name is sent.
    """
    if x_person_name is None:
        raise InvalidPerson("INVALID_PERSON_NAME", "Enter your name to continue.")
    try:
        return to_person(unquote(x_person_name))
    except ValueError as error:
        raise InvalidPerson("INVALID_PERSON_NAME", str(error)) from error


StoreDep = Annotated[InMemoryStore, Depends(get_store)]
CurrentPerson = Annotated[Person, Depends(get_current_person)]


def get_meeting_service(store: StoreDep) -> MeetingService:
    return MeetingService(store)


MeetingServiceDep = Annotated[MeetingService, Depends(get_meeting_service)]


def get_task_service(store: StoreDep) -> TaskService:
    return TaskService(store)


TaskServiceDep = Annotated[TaskService, Depends(get_task_service)]
