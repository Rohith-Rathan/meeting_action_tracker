import dataclasses
import datetime as dt

import pytest

from app.models.domain import MeetingRecord, Person, TaskRecord, TaskStatus
from app.store.memory_store import InMemoryStore

NOW = dt.datetime(2026, 9, 1, tzinfo=dt.UTC)
SHEBA = Person("Sheba", "sheba")


def make_meeting(store: InMemoryStore) -> MeetingRecord:
    meeting = MeetingRecord(
        id=store.next_meeting_id(),
        title="Standup",
        date=dt.date(2026, 9, 10),
        created_by=SHEBA,
        attendees=(SHEBA,),
        created_at=NOW,
    )
    store.add_meeting(meeting)
    return meeting


def make_task(store: InMemoryStore, meeting_id: str) -> TaskRecord:
    task = TaskRecord(
        id=store.next_task_id(),
        meeting_id=meeting_id,
        title="Do it",
        assignee=SHEBA,
        status=TaskStatus.TODO,
        created_at=NOW,
        updated_at=NOW,
    )
    store.add_task(task)
    return task


def test_ids_are_sequential_and_zero_padded():
    store = InMemoryStore()
    assert [store.next_meeting_id() for _ in range(3)] == ["M001", "M002", "M003"]
    assert [store.next_task_id() for _ in range(2)] == ["T001", "T002"]


def test_ids_grow_past_999():
    store = InMemoryStore()
    for _ in range(999):
        store.next_meeting_id()
    assert store.next_meeting_id() == "M1000"


def test_task_ids_are_never_reused_after_delete():
    store = InMemoryStore()
    meeting = make_meeting(store)
    first = make_task(store, meeting.id)
    store.delete_task(first.id)
    second = make_task(store, meeting.id)
    assert first.id == "T001"
    assert second.id == "T002"


def test_records_are_immutable_so_callers_cannot_mutate_the_store():
    store = InMemoryStore()
    meeting = make_meeting(store)
    fetched = store.get_meeting(meeting.id)
    with pytest.raises(dataclasses.FrozenInstanceError):
        fetched.title = "Hacked"  # type: ignore[misc]
    listed = store.list_meetings()
    listed.clear()
    assert store.get_meeting(meeting.id).title == "Standup"
    assert len(store.list_meetings()) == 1


def test_tasks_are_indexed_by_meeting_in_creation_order():
    store = InMemoryStore()
    meeting = make_meeting(store)
    tasks = [make_task(store, meeting.id) for _ in range(3)]
    assert [t.id for t in store.list_tasks_for_meeting(meeting.id)] == [t.id for t in tasks]
    assert store.count_tasks_for_meeting(meeting.id) == 3
    store.delete_task(tasks[1].id)
    assert [t.id for t in store.list_tasks_for_meeting(meeting.id)] == [tasks[0].id, tasks[2].id]


def test_update_task_replaces_record():
    store = InMemoryStore()
    meeting = make_meeting(store)
    task = make_task(store, meeting.id)
    store.update_task(dataclasses.replace(task, status=TaskStatus.COMPLETED))
    assert store.get_task(task.id).status is TaskStatus.COMPLETED


def test_task_requires_existing_meeting():
    store = InMemoryStore()
    with pytest.raises(KeyError):
        make_task(store, "M999")


def test_reset_clears_data_and_counters():
    store = InMemoryStore()
    meeting = make_meeting(store)
    make_task(store, meeting.id)
    store.reset()
    assert store.list_meetings() == []
    assert store.list_tasks() == []
    assert store.next_meeting_id() == "M001"
    assert store.next_task_id() == "T001"


def test_transaction_is_reentrant():
    store = InMemoryStore()
    with store.transaction(), store.transaction():
        make_meeting(store)
    assert len(store.list_meetings()) == 1
