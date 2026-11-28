import datetime as dt
from typing import Annotated

from fastapi import APIRouter, Query, Response

from app.api.deps import CurrentPerson, MeetingServiceDep
from app.api.errors import error_responses
from app.schemas.mappers import to_meeting_detail, to_meeting_summary
from app.schemas.meeting import MeetingCreate, MeetingDetail, MeetingSummary

router = APIRouter(prefix="/api/meetings", tags=["meetings"])


@router.get("", response_model=list[MeetingSummary], responses=error_responses(400, 422))
def list_meetings(
    person: CurrentPerson,
    service: MeetingServiceDep,
    date_from: Annotated[dt.date | None, Query(alias="from")] = None,
    date_to: Annotated[dt.date | None, Query(alias="to")] = None,
) -> list[MeetingSummary]:
    """Meetings visible to the caller. Calendar passes a month range; Previous Meetings none."""
    views = service.list_visible(person, date_from, date_to)
    return [to_meeting_summary(view, person) for view in views]


@router.post(
    "",
    status_code=201,
    response_model=MeetingDetail,
    responses=error_responses(400, 422),
)
def create_meeting(
    body: MeetingCreate,
    person: CurrentPerson,
    service: MeetingServiceDep,
    response: Response,
) -> MeetingDetail:
    view = service.create(person, body.title, body.date, body.attendees)
    response.headers["Location"] = f"/api/meetings/{view.meeting.id}"
    return to_meeting_detail(view, person)


@router.get(
    "/{meeting_id}",
    response_model=MeetingDetail,
    responses=error_responses(400, 404),
)
def get_meeting(
    meeting_id: str, person: CurrentPerson, service: MeetingServiceDep
) -> MeetingDetail:
    return to_meeting_detail(service.get_visible(person, meeting_id), person)
