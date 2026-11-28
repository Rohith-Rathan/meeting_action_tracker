"""Domain records and value objects (data-model.md §1–§2, §7).

Records are frozen dataclasses: the store hands out the same immutable objects instead of
copies, so no caller can change shared state outside a store transaction (research R6).
"""

from __future__ import annotations

import datetime as dt
from dataclasses import dataclass
from enum import StrEnum


class TaskStatus(StrEnum):
    """The only three task statuses (FR-023). Defined once; reused everywhere."""

    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


@dataclass(frozen=True, slots=True)
class Person:
    """A person exists only as a name (Person.display_name, Person.key)."""

    display_name: str
    key: str

    def is_same_as(self, other: Person) -> bool:
        return self.key == other.key


@dataclass(frozen=True, slots=True)
class MeetingRecord:
    id: str
    title: str
    date: dt.date
    created_by: Person
    attendees: tuple[Person, ...]
    created_at: dt.datetime

    def find_attendee(self, key: str) -> Person | None:
        return next((person for person in self.attendees if person.key == key), None)

    def is_creator(self, person: Person) -> bool:
        return self.created_by.is_same_as(person)

    def is_visible_to(self, person: Person) -> bool:
        """FR-031: only the creator and attendees can see a meeting."""
        return self.is_creator(person) or self.find_attendee(person.key) is not None


@dataclass(frozen=True, slots=True)
class TaskRecord:
    id: str
    meeting_id: str
    title: str
    assignee: Person
    status: TaskStatus
    created_at: dt.datetime
    updated_at: dt.datetime


@dataclass(frozen=True, slots=True)
class MeetingSummaryView:
    """A meeting plus its task count (derived view, not stored)."""

    meeting: MeetingRecord
    task_count: int


@dataclass(frozen=True, slots=True)
class MeetingView:
    """A meeting plus its tasks in creation order (derived view, not stored)."""

    meeting: MeetingRecord
    tasks: tuple[TaskRecord, ...]


@dataclass(frozen=True, slots=True)
class MyTaskView:
    """One of the current person's tasks plus its meeting (derived view, not stored)."""

    task: TaskRecord
    meeting: MeetingRecord


def sequence_number(record_id: str) -> int:
    """Numeric part of an `M###` / `T###` id, used as a stable sort tiebreaker."""
    return int(record_id[1:])


def utc_now() -> dt.datetime:
    return dt.datetime.now(dt.UTC)
