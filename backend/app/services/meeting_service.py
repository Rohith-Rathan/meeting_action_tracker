"""Meeting use cases and the visibility rule (FR-012–FR-016, FR-029, FR-031; rules B2–B4)."""

from __future__ import annotations

import datetime as dt
from collections.abc import Iterable

from app.models.domain import (
    MeetingRecord,
    MeetingSummaryView,
    MeetingView,
    Person,
    sequence_number,
    utc_now,
)
from app.models.names import to_person
from app.models.validation import MAX_ATTENDEES, clean_title
from app.services.exceptions import FieldError, NotFound, ValidationFailed
from app.store.memory_store import InMemoryStore

MEETING_NOT_FOUND_MESSAGE = "This meeting doesn't exist or isn't shared with you."


def require_title(raw: str) -> str:
    try:
        return clean_title(raw)
    except ValueError as error:
        raise ValidationFailed(
            "VALIDATION_ERROR", str(error), [FieldError("title", str(error))]
        ) from error


def visible_meeting_or_404(store: InMemoryStore, person: Person, meeting_id: str) -> MeetingRecord:
    """Return the meeting if `person` may see it; otherwise behave as if it doesn't exist (R4)."""
    meeting = store.get_meeting(meeting_id)
    if meeting is None or not meeting.is_visible_to(person):
        raise NotFound("MEETING_NOT_FOUND", MEETING_NOT_FOUND_MESSAGE)
    return meeting


def _clean_attendees(names: Iterable[str]) -> tuple[Person, ...]:
    """Validate attendee names and merge duplicates by key, keeping the first spelling (B3)."""
    attendees: dict[str, Person] = {}
    for index, raw in enumerate(names):
        try:
            person = to_person(raw)
        except ValueError as error:
            raise ValidationFailed(
                "VALIDATION_ERROR", str(error), [FieldError(f"attendees.{index}", str(error))]
            ) from error
        attendees.setdefault(person.key, person)
    if len(attendees) > MAX_ATTENDEES:
        message = f"A meeting can have at most {MAX_ATTENDEES} attendees."
        raise ValidationFailed("VALIDATION_ERROR", message, [FieldError("attendees", message)])
    return tuple(attendees.values())


def _newest_first(meeting: MeetingRecord) -> tuple[dt.date, dt.datetime, int]:
    return (meeting.date, meeting.created_at, sequence_number(meeting.id))


class MeetingService:
    def __init__(self, store: InMemoryStore) -> None:
        self._store = store

    def create(
        self, person: Person, title: str, date: dt.date, attendee_names: Iterable[str]
    ) -> MeetingView:
        clean = require_title(title)
        attendees = _clean_attendees(attendee_names)
        with self._store.transaction():
            meeting = MeetingRecord(
                id=self._store.next_meeting_id(),
                title=clean,
                date=date,
                created_by=person,
                attendees=attendees,
                created_at=utc_now(),
            )
            self._store.add_meeting(meeting)
            return MeetingView(meeting=meeting, tasks=())

    def list_visible(
        self,
        person: Person,
        date_from: dt.date | None = None,
        date_to: dt.date | None = None,
    ) -> list[MeetingSummaryView]:
        """Meetings the person created or attends, newest date first (FR-009, FR-029)."""
        if date_from and date_to and date_from > date_to:
            message = "'from' must be on or before 'to'."
            raise ValidationFailed("VALIDATION_ERROR", message, [FieldError("from", message)])
        with self._store.transaction():
            meetings = [
                meeting
                for meeting in self._store.list_meetings()
                if meeting.is_visible_to(person)
                and (date_from is None or meeting.date >= date_from)
                and (date_to is None or meeting.date <= date_to)
            ]
            meetings.sort(key=_newest_first, reverse=True)
            return [
                MeetingSummaryView(meeting, self._store.count_tasks_for_meeting(meeting.id))
                for meeting in meetings
            ]

    def get_visible(self, person: Person, meeting_id: str) -> MeetingView:
        with self._store.transaction():
            meeting = visible_meeting_or_404(self._store, person, meeting_id)
            tasks = tuple(self._store.list_tasks_for_meeting(meeting.id))
            return MeetingView(meeting=meeting, tasks=tasks)
