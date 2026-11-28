"""Task use cases (FR-017–FR-028; rules B5–B13 in data-model.md §5).

Every use case runs inside one store transaction and checks, in order:
visibility (404) → permission (403) → business validation (422) → mutation.
"""

from __future__ import annotations

import dataclasses

from app.models.domain import (
    MeetingRecord,
    MyTaskView,
    Person,
    TaskRecord,
    TaskStatus,
    sequence_number,
    utc_now,
)
from app.models.names import normalize_name
from app.services.exceptions import FieldError, Forbidden, NotFound, ValidationFailed
from app.services.meeting_service import require_title, visible_meeting_or_404
from app.store.memory_store import InMemoryStore

TASK_NOT_FOUND_MESSAGE = "This task no longer exists or isn't shared with you."


class TaskService:
    def __init__(self, store: InMemoryStore) -> None:
        self._store = store

    # --- helpers -------------------------------------------------------------------------------

    def _visible_task(self, person: Person, task_id: str) -> tuple[TaskRecord, MeetingRecord]:
        """A task in a meeting the person can't see behaves as nonexistent (rule B13)."""
        task = self._store.get_task(task_id)
        meeting = self._store.get_meeting(task.meeting_id) if task else None
        if task is None or meeting is None or not meeting.is_visible_to(person):
            raise NotFound("TASK_NOT_FOUND", TASK_NOT_FOUND_MESSAGE)
        return task, meeting

    @staticmethod
    def _require_creator(meeting: MeetingRecord, person: Person) -> None:
        if not meeting.is_creator(person):
            raise Forbidden(
                "NOT_MEETING_CREATOR",
                f"Only the meeting's creator ({meeting.created_by.display_name}) "
                "can add, edit, or delete its tasks.",
            )

    @staticmethod
    def _resolve_assignee(meeting: MeetingRecord, raw_name: str) -> Person:
        """The assignee must be one of the meeting's attendees (rule B7)."""
        attendee = meeting.find_attendee(normalize_name(raw_name))
        if attendee is None:
            names = ", ".join(p.display_name for p in meeting.attendees) or "nobody yet"
            raise ValidationFailed(
                "ASSIGNEE_NOT_ATTENDEE",
                f"{raw_name.strip() or 'That person'} is not an attendee of this meeting.",
                [FieldError("assignee", f"Must be one of: {names}")],
            )
        return attendee

    # --- creator use cases ---------------------------------------------------------------------

    def create(self, person: Person, meeting_id: str, title: str, assignee: str) -> TaskRecord:
        with self._store.transaction():
            meeting = visible_meeting_or_404(self._store, person, meeting_id)
            self._require_creator(meeting, person)
            clean_title = require_title(title)
            attendee = self._resolve_assignee(meeting, assignee)
            now = utc_now()
            task = TaskRecord(
                id=self._store.next_task_id(),
                meeting_id=meeting.id,
                title=clean_title,
                assignee=attendee,
                status=TaskStatus.TODO,
                created_at=now,
                updated_at=now,
            )
            self._store.add_task(task)
            return task

    def update(
        self,
        person: Person,
        task_id: str,
        title: str | None = None,
        assignee: str | None = None,
    ) -> TaskRecord:
        with self._store.transaction():
            task, meeting = self._visible_task(person, task_id)
            self._require_creator(meeting, person)
            if title is None and assignee is None:
                raise ValidationFailed("VALIDATION_ERROR", "Provide a new title or assignee.")
            changes: dict[str, object] = {"updated_at": utc_now()}
            if title is not None:
                changes["title"] = require_title(title)
            if assignee is not None:
                changes["assignee"] = self._resolve_assignee(meeting, assignee)
            updated = dataclasses.replace(task, **changes)
            self._store.update_task(updated)
            return updated

    def delete(self, person: Person, task_id: str) -> None:
        with self._store.transaction():
            task, meeting = self._visible_task(person, task_id)
            self._require_creator(meeting, person)
            self._store.delete_task(task.id)

    # --- assignee use cases --------------------------------------------------------------------

    def set_status(self, person: Person, task_id: str, status: TaskStatus | str) -> TaskRecord:
        """Only the assignee may change status; any transition is allowed (rule B9, FR-024)."""
        with self._store.transaction():
            task, _meeting = self._visible_task(person, task_id)
            if not task.assignee.is_same_as(person):
                raise Forbidden(
                    "NOT_TASK_ASSIGNEE",
                    f"Only {task.assignee.display_name} (the assignee) can change this "
                    "task's status.",
                )
            try:
                new_status = TaskStatus(status)
            except ValueError as error:
                allowed = ", ".join(s.value for s in TaskStatus)
                message = f"Status must be one of: {allowed}."
                raise ValidationFailed(
                    "VALIDATION_ERROR", message, [FieldError("status", message)]
                ) from error
            if new_status is task.status:
                return task
            updated = dataclasses.replace(task, status=new_status, updated_at=utc_now())
            self._store.update_task(updated)
            return updated

    def list_for_person(self, person: Person) -> list[MyTaskView]:
        """Tasks assigned to `person` across all meetings, by meeting date (rule B11, FR-025)."""
        with self._store.transaction():
            views = []
            for task in self._store.list_tasks():
                if not task.assignee.is_same_as(person):
                    continue
                meeting = self._store.get_meeting(task.meeting_id)
                if meeting is not None:
                    views.append(MyTaskView(task=task, meeting=meeting))
            views.sort(
                key=lambda view: (
                    view.meeting.date,
                    view.task.created_at,
                    sequence_number(view.task.id),
                )
            )
            return views
