import datetime as dt

import pytest

from app.models.names import to_person
from app.services.exceptions import NotFound, ValidationFailed
from app.services.meeting_service import MeetingService
from app.store.memory_store import InMemoryStore

SHEBA = to_person("Sheba")
RAHUL = to_person("Rahul")
PRIYA = to_person("Priya")
SEPT_10 = dt.date(2026, 9, 10)


@pytest.fixture
def service():
    return MeetingService(InMemoryStore())


def test_create_stores_creator_and_cleaned_attendees(service):
    view = service.create(SHEBA, "  Standup ", SEPT_10, ["Sheba", " rahul ", "RAHUL", "John"])
    meeting = view.meeting
    assert meeting.id == "M001"
    assert meeting.title == "Standup"
    assert meeting.created_by == SHEBA
    assert [p.display_name for p in meeting.attendees] == ["Sheba", "rahul", "John"]
    assert view.tasks == ()


def test_create_validates_title_and_attendees_without_http(service):
    with pytest.raises(ValidationFailed):
        service.create(SHEBA, "   ", SEPT_10, [])
    with pytest.raises(ValidationFailed):
        service.create(SHEBA, "x" * 121, SEPT_10, [])
    with pytest.raises(ValidationFailed):
        service.create(SHEBA, "Sync", SEPT_10, [""])
    with pytest.raises(ValidationFailed):
        service.create(SHEBA, "Sync", SEPT_10, [f"P{i}" for i in range(51)])


def test_visibility_rule_creator_or_attendee(service):
    meeting = service.create(SHEBA, "Sync", SEPT_10, ["Rahul"]).meeting
    assert meeting.is_visible_to(SHEBA)
    assert meeting.is_visible_to(to_person("rahul"))
    assert not meeting.is_visible_to(PRIYA)


def test_get_visible_hides_meetings_from_non_attendees(service):
    service.create(SHEBA, "Sync", SEPT_10, ["Rahul"])
    assert service.get_visible(RAHUL, "M001").meeting.title == "Sync"
    with pytest.raises(NotFound) as error:
        service.get_visible(PRIYA, "M001")
    assert error.value.code == "MEETING_NOT_FOUND"
    with pytest.raises(NotFound):
        service.get_visible(SHEBA, "M404")


def test_list_visible_filters_by_range_and_visibility(service):
    service.create(SHEBA, "Aug", dt.date(2026, 8, 31), ["Rahul"])
    service.create(SHEBA, "Sep", dt.date(2026, 9, 1), ["Rahul"])
    service.create(SHEBA, "Hidden", dt.date(2026, 9, 2), [])
    result = service.list_visible(RAHUL, dt.date(2026, 9, 1), dt.date(2026, 9, 30))
    assert [view.meeting.title for view in result] == ["Sep"]


def test_list_visible_sorts_newest_date_first_then_newest_created(service):
    service.create(SHEBA, "Old", dt.date(2026, 8, 1), [])
    service.create(SHEBA, "Same day first", SEPT_10, [])
    service.create(SHEBA, "Same day second", SEPT_10, [])
    titles = [view.meeting.title for view in service.list_visible(SHEBA)]
    assert titles == ["Same day second", "Same day first", "Old"]


def test_task_count_starts_at_zero(service):
    service.create(SHEBA, "Sync", SEPT_10, [])
    assert service.list_visible(SHEBA)[0].task_count == 0


def test_list_visible_rejects_inverted_range(service):
    with pytest.raises(ValidationFailed):
        service.list_visible(SHEBA, dt.date(2026, 9, 30), dt.date(2026, 9, 1))
