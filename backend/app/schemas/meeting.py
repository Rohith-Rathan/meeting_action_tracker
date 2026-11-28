"""Meeting request/response schemas (contracts/rest-api.md).

MeetingCreate validates data-model.md MeetingRecord.title, MeetingRecord.date and
MeetingRecord.attendees (each entry per Person.display_name; at most 50 entries).
"""

import datetime as dt

from pydantic import BaseModel, ConfigDict, Field

from app.models.validation import MAX_ATTENDEES
from app.schemas.fields import PersonName, Title
from app.schemas.task import TaskOut


class MeetingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Title
    date: dt.date
    attendees: list[PersonName] = Field(default_factory=list, max_length=MAX_ATTENDEES)


class MeetingSummary(BaseModel):
    id: str
    title: str
    date: dt.date
    created_by: str
    attendees: list[str]
    task_count: int
    is_creator: bool


class MeetingDetail(MeetingSummary):
    can_manage_tasks: bool
    tasks: list[TaskOut]
