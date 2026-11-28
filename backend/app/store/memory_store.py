"""The centralized in-memory data store (Principle II/III, data-model.md §3, research R5/R6).

All shared data lives in one InMemoryStore inside the single backend process. Every read and
write takes the same re-entrant lock; services wrap a whole use case (read → check rules →
mutate) in `transaction()` so rule checks and writes are atomic.
"""

from __future__ import annotations

import threading
from collections.abc import Iterator
from contextlib import contextmanager

from app.models.domain import MeetingRecord, TaskRecord


class InMemoryStore:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._meetings: dict[str, MeetingRecord] = {}
        self._tasks: dict[str, TaskRecord] = {}
        self._task_ids_by_meeting: dict[str, list[str]] = {}
        self._meeting_seq = 0
        self._task_seq = 0

    @contextmanager
    def transaction(self) -> Iterator[InMemoryStore]:
        with self._lock:
            yield self

    def reset(self) -> None:
        with self._lock:
            self._meetings.clear()
            self._tasks.clear()
            self._task_ids_by_meeting.clear()
            self._meeting_seq = 0
            self._task_seq = 0

    # --- ID generation (never reused within the running process) ---------------------------

    def next_meeting_id(self) -> str:
        with self._lock:
            self._meeting_seq += 1
            return f"M{self._meeting_seq:03d}"

    def next_task_id(self) -> str:
        with self._lock:
            self._task_seq += 1
            return f"T{self._task_seq:03d}"

    # --- Meetings ----------------------------------------------------------------------------

    def add_meeting(self, meeting: MeetingRecord) -> None:
        with self._lock:
            if meeting.id in self._meetings:
                raise KeyError(f"Meeting {meeting.id} already exists")
            self._meetings[meeting.id] = meeting
            self._task_ids_by_meeting[meeting.id] = []

    def get_meeting(self, meeting_id: str) -> MeetingRecord | None:
        with self._lock:
            return self._meetings.get(meeting_id)

    def list_meetings(self) -> list[MeetingRecord]:
        with self._lock:
            return list(self._meetings.values())

    # --- Tasks -------------------------------------------------------------------------------

    def add_task(self, task: TaskRecord) -> None:
        with self._lock:
            if task.meeting_id not in self._meetings:
                raise KeyError(f"Meeting {task.meeting_id} does not exist")
            if task.id in self._tasks:
                raise KeyError(f"Task {task.id} already exists")
            self._tasks[task.id] = task
            self._task_ids_by_meeting[task.meeting_id].append(task.id)

    def get_task(self, task_id: str) -> TaskRecord | None:
        with self._lock:
            return self._tasks.get(task_id)

    def update_task(self, task: TaskRecord) -> None:
        with self._lock:
            existing = self._tasks.get(task.id)
            if existing is None:
                raise KeyError(f"Task {task.id} does not exist")
            if existing.meeting_id != task.meeting_id:
                raise ValueError("A task cannot move to another meeting")
            self._tasks[task.id] = task

    def delete_task(self, task_id: str) -> None:
        with self._lock:
            task = self._tasks.pop(task_id)
            self._task_ids_by_meeting[task.meeting_id].remove(task_id)

    def list_tasks_for_meeting(self, meeting_id: str) -> list[TaskRecord]:
        with self._lock:
            ids = self._task_ids_by_meeting.get(meeting_id, [])
            return [self._tasks[task_id] for task_id in ids]

    def count_tasks_for_meeting(self, meeting_id: str) -> int:
        with self._lock:
            return len(self._task_ids_by_meeting.get(meeting_id, []))

    def list_tasks(self) -> list[TaskRecord]:
        with self._lock:
            return list(self._tasks.values())
