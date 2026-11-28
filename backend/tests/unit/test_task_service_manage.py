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
def store():
    return InMemoryStore()


@pytest.fixture
def tasks(store):
    MeetingService(store).create(SHEBA, "Sync", dt.date(2026, 9, 10), ["Sheba", "Rahul", "John"])
    return TaskService(store)


def test_create_defaults_to_todo_and_links_meeting(tasks):
    task = tasks.create(SHEBA, "M001", "Prepare", "rahul")
    assert task.status is TaskStatus.TODO
    assert task.meeting_id == "M001"
    assert task.assignee == RAHUL


def test_only_creator_manages_tasks(tasks):
    with pytest.raises(Forbidden) as error:
        tasks.create(RAHUL, "M001", "Prepare", "Rahul")
    assert error.value.code == "NOT_MEETING_CREATOR"
    task = tasks.create(SHEBA, "M001", "Prepare", "Rahul")
    with pytest.raises(Forbidden):
        tasks.update(JOHN, task.id, title="Mine")
    with pytest.raises(Forbidden):
        tasks.delete(RAHUL, task.id)


def test_assignee_must_be_attendee(tasks):
    with pytest.raises(ValidationFailed) as error:
        tasks.create(SHEBA, "M001", "Prepare", "Priya")
    assert error.value.code == "ASSIGNEE_NOT_ATTENDEE"


def test_title_rules_apply_without_http(tasks):
    with pytest.raises(ValidationFailed):
        tasks.create(SHEBA, "M001", "  ", "Rahul")
    with pytest.raises(ValidationFailed):
        tasks.create(SHEBA, "M001", "x" * 121, "Rahul")


def test_update_requires_a_change(tasks):
    task = tasks.create(SHEBA, "M001", "Prepare", "Rahul")
    with pytest.raises(ValidationFailed):
        tasks.update(SHEBA, task.id)


def test_update_changes_fields_and_timestamp(tasks):
    task = tasks.create(SHEBA, "M001", "Prepare", "Rahul")
    updated = tasks.update(SHEBA, task.id, title="Prepare slides", assignee="JOHN")
    assert updated.title == "Prepare slides"
    assert updated.assignee == JOHN
    assert updated.updated_at >= task.updated_at


def test_hidden_meeting_tasks_behave_as_missing(tasks):
    task = tasks.create(SHEBA, "M001", "Prepare", "Rahul")
    with pytest.raises(NotFound) as error:
        tasks.update(PRIYA, task.id, title="x")
    assert error.value.code == "TASK_NOT_FOUND"
    with pytest.raises(NotFound):
        tasks.delete(PRIYA, task.id)


def test_check_order_is_404_then_403_then_422(tasks):
    with pytest.raises(NotFound):  # missing meeting beats bad input
        tasks.create(RAHUL, "M999", "", "Nobody")
    with pytest.raises(Forbidden):  # permission beats bad input
        tasks.create(RAHUL, "M001", "", "Nobody")
    with pytest.raises(ValidationFailed):
        tasks.create(SHEBA, "M001", "Fine", "Nobody")


def test_delete_removes_task(store, tasks):
    task = tasks.create(SHEBA, "M001", "Prepare", "Rahul")
    tasks.delete(SHEBA, task.id)
    assert store.get_task(task.id) is None
    with pytest.raises(NotFound):
        tasks.delete(SHEBA, task.id)
