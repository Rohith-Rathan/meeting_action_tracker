"""Domain records (+ the viewing person) → response schemas. Viewer flags are computed here."""

from app.models.domain import (
    MeetingRecord,
    MeetingSummaryView,
    MeetingView,
    MyTaskView,
    Person,
    TaskRecord,
)
from app.schemas.meeting import MeetingDetail, MeetingSummary
from app.schemas.person import PersonOut
from app.schemas.task import MyTaskItem, TaskOut


def to_person_out(person: Person) -> PersonOut:
    return PersonOut(name=person.display_name, key=person.key)


def _meeting_fields(meeting: MeetingRecord, task_count: int, viewer: Person) -> dict:
    return {
        "id": meeting.id,
        "title": meeting.title,
        "date": meeting.date,
        "created_by": meeting.created_by.display_name,
        "attendees": [person.display_name for person in meeting.attendees],
        "task_count": task_count,
        "is_creator": meeting.is_creator(viewer),
    }


def to_task_out(task: TaskRecord, viewer: Person) -> TaskOut:
    return TaskOut(
        id=task.id,
        meeting_id=task.meeting_id,
        title=task.title,
        assignee=task.assignee.display_name,
        status=task.status,
        created_at=task.created_at,
        updated_at=task.updated_at,
        can_update_status=task.assignee.is_same_as(viewer),
    )


def to_my_task_item(view: MyTaskView) -> MyTaskItem:
    return MyTaskItem(
        id=view.task.id,
        title=view.task.title,
        status=view.task.status,
        meeting_id=view.meeting.id,
        meeting_title=view.meeting.title,
        meeting_date=view.meeting.date,
    )


def to_meeting_summary(view: MeetingSummaryView, viewer: Person) -> MeetingSummary:
    return MeetingSummary(**_meeting_fields(view.meeting, view.task_count, viewer))


def to_meeting_detail(view: MeetingView, viewer: Person) -> MeetingDetail:
    return MeetingDetail(
        **_meeting_fields(view.meeting, len(view.tasks), viewer),
        can_manage_tasks=view.meeting.is_creator(viewer),
        tasks=[to_task_out(task, viewer) for task in view.tasks],
    )
