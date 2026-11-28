"""Service-layer tests for assignee status changes and My Tasks, without HTTP (Principle IX)."""

import datetime as dt

import pytest

from app.models.domain import TaskStatus
from app.models.names import to_person
from app.services.exceptions import Forbidden, NotFound, ValidationFailed
from app.services.meeting_service import MeetingService
from app.services.task_service import TaskService
from app.store.memory_store import InMemoryStore

SHEBA, RAHUL, JOHN, PRIYA = (to_person(n) for n in ["Sheba", "Rahul", "John", "Priya"])


@pytest.fixture
def tasks():
    store = InMemoryStore()
    meetings = MeetingService(store)
    meetings.create(SHEBA, "Project Discussion", dt.date(2026, 9, 10), ["Sheba", "Rahul", "John"])
    meetings.create(RAHUL, "Sprint Planning", dt.date(2026, 9, 7), ["Rahul"])
    service = TaskService(store)
    service.create(SHEBA, "M001", "Prepare presentation", "Rahul")  # T001
    service.create(SHEBA, "M001", "Design document", "Sheba")  # T002
    service.create(RAHUL, "M002", "Book meeting room", "rahul")  # T003
    return service


# --- set_status (rules B9, B13; FR-024) ------------------------------------------------------


@pytest.mark.parametrize("target", list(TaskStatus))
def test_assignee_can_set_any_status(tasks, target):
    assert tasks.set_status(RAHUL, "T001", target).status is target


def test_backwards_transition_is_allowed(tasks):
    tasks.set_status(RAHUL, "T001", TaskStatus.COMPLETED)
    assert tasks.set_status(RAHUL, "T001", "in_progress").status is TaskStatus.IN_PROGRESS


def test_same_status_is_idempotent(tasks):
    before = tasks.set_status(RAHUL, "T001", TaskStatus.TODO)
    after = tasks.set_status(RAHUL, "T001", TaskStatus.TODO)
    assert after == before


def test_matching_ignores_case_and_spaces(tasks):
    assert tasks.set_status(to_person("  RAHUL "), "T001", "completed").status == "completed"


def test_creator_who_is_not_assignee_is_forbidden(tasks):
    with pytest.raises(Forbidden) as error:
        tasks.set_status(SHEBA, "T001", TaskStatus.COMPLETED)
    assert error.value.code == "NOT_TASK_ASSIGNEE"


def test_hidden_or_missing_task_is_not_found(tasks):
    with pytest.raises(NotFound):
        tasks.set_status(PRIYA, "T001", TaskStatus.COMPLETED)
    with pytest.raises(NotFound):
        tasks.set_status(RAHUL, "T999", TaskStatus.COMPLETED)


def test_check_order_is_404_then_403_then_422(tasks):
    with pytest.raises(NotFound):
        tasks.set_status(PRIYA, "T001", "bogus")
    with pytest.raises(Forbidden):
        tasks.set_status(JOHN, "T001", "bogus")
    with pytest.raises(ValidationFailed):
        tasks.set_status(RAHUL, "T001", "bogus")


# --- list_for_person (rule B11; FR-025) ------------------------------------------------------


def test_list_for_person_returns_only_their_tasks_with_meeting(tasks):
    views = tasks.list_for_person(to_person("rahul"))
    assert [(v.task.id, v.meeting.title) for v in views] == [
        ("T003", "Sprint Planning"),  # 7 Sep before 10 Sep
        ("T001", "Project Discussion"),
    ]
    assert [v.task.id for v in tasks.list_for_person(SHEBA)] == ["T002"]
    assert tasks.list_for_person(PRIYA) == []
