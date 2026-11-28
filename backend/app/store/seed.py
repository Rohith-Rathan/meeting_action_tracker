"""Optional demo data from the approved mockup (research R16).

Loaded only when SEED_DEMO_DATA=true, through the real services so every business rule applies.
Useful because Render's free tier wipes memory whenever the service sleeps or restarts.

The mockup's dates (10 and 7 September, 28 August) are kept as day-of-month positions but moved
to the current month and the month before, so the calendar shows the demo data as soon as it opens.
"""

from __future__ import annotations

import datetime as dt

from app.models.domain import TaskStatus
from app.models.names import to_person
from app.services.meeting_service import MeetingService
from app.services.task_service import TaskService
from app.store.memory_store import InMemoryStore

# (creator, title, (months back, day of month), attendees, [(task title, assignee, status), ...])
DEMO_MEETINGS = [
    (
        "Sheba",
        "Project Discussion",
        (0, 10),
        ["Sheba", "Rahul", "John"],
        [
            ("Prepare presentation", "Rahul", TaskStatus.TODO),
            ("Design document", "Sheba", TaskStatus.IN_PROGRESS),
            ("Review presentation", "John", TaskStatus.COMPLETED),
        ],
    ),
    (
        "Rahul",
        "Sprint Planning",
        (0, 7),
        ["Sheba", "Rahul"],
        [
            ("Book meeting room", "Rahul", TaskStatus.TODO),
            ("Team review", "Rahul", TaskStatus.COMPLETED),
        ],
    ),
    (
        "John",
        "Design Review",
        (1, 28),
        ["John", "Rahul"],
        [
            ("Update timeline", "Rahul", TaskStatus.IN_PROGRESS),
            ("Share notes", "John", TaskStatus.COMPLETED),
        ],
    ),
]


def _demo_date(today: dt.date, months_back: int, day: int) -> dt.date:
    first_of_month = today.replace(day=1)
    for _ in range(months_back):
        first_of_month = (first_of_month - dt.timedelta(days=1)).replace(day=1)
    return first_of_month.replace(day=day)  # days used are <= 28, valid in every month


def seed_demo_data(store: InMemoryStore, today: dt.date | None = None) -> None:
    today = today or dt.date.today()
    meetings = MeetingService(store)
    tasks = TaskService(store)
    for creator_name, title, (months_back, day), attendees, task_specs in DEMO_MEETINGS:
        date = _demo_date(today, months_back, day)
        creator = to_person(creator_name)
        meeting = meetings.create(creator, title, date, attendees).meeting
        for task_title, assignee_name, status in task_specs:
            task = tasks.create(creator, meeting.id, task_title, assignee_name)
            if status is not TaskStatus.TODO:
                tasks.set_status(to_person(assignee_name), task.id, status)
