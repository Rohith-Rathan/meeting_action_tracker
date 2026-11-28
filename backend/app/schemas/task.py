"""Task request/response schemas (contracts/rest-api.md).

TaskCreate/TaskUpdate validate data-model.md TaskRecord.title and TaskRecord.assignee.
"""

import datetime as dt
from typing import Self

from pydantic import BaseModel, ConfigDict, model_validator

from app.models.domain import TaskStatus
from app.schemas.fields import PersonName, Title


class TaskCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Title
    assignee: PersonName


class TaskUpdate(BaseModel):
    """Creator edits: title and/or assignee. Status and meeting can't change here (rule B12)."""

    model_config = ConfigDict(extra="forbid")

    title: Title | None = None
    assignee: PersonName | None = None

    @model_validator(mode="after")
    def require_a_change(self) -> Self:
        if self.title is None and self.assignee is None:
            raise ValueError("Provide a new title or assignee.")
        return self


class TaskStatusUpdate(BaseModel):
    """Assignee status change. Validates data-model.md TaskRecord.status (TaskStatus enum)."""

    model_config = ConfigDict(extra="forbid")

    status: TaskStatus


class MyTaskItem(BaseModel):
    id: str
    title: str
    status: TaskStatus
    meeting_id: str
    meeting_title: str
    meeting_date: dt.date


class TaskOut(BaseModel):
    id: str
    meeting_id: str
    title: str
    assignee: str
    status: TaskStatus
    created_at: dt.datetime
    updated_at: dt.datetime
    can_update_status: bool
