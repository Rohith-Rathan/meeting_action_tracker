"""Previous Meetings = GET /api/meetings without a range (FR-029, FR-030)."""

from tests.conftest import as_person, create_meeting, create_task


def previous(client, person):
    response = client.get("/api/meetings", headers=as_person(person))
    assert response.status_code == 200, response.text
    return response.json()


def test_lists_only_visible_meetings_newest_date_first(client):
    create_meeting(client, title="August review", date="2026-08-28", attendees=["Rahul"])
    create_meeting(client, title="Kickoff", date="2026-09-10", attendees=["Rahul"])
    create_meeting(client, creator="John", title="John only", date="2026-09-20", attendees=[])
    create_meeting(client, title="Same day, later", date="2026-09-10", attendees=["Rahul"])

    titles = [m["title"] for m in previous(client, "Rahul")]
    assert titles == ["Same day, later", "Kickoff", "August review"]
    assert [m["title"] for m in previous(client, "John")] == ["John only"]


def test_future_meetings_are_included(client):
    create_meeting(client, title="Next year", date="2027-03-01")
    assert [m["title"] for m in previous(client, "Sheba")] == ["Next year"]


def test_task_count_tracks_added_and_deleted_tasks(client):
    create_meeting(client)
    assert previous(client, "Sheba")[0]["task_count"] == 0
    create_task(client, "M001", "One", "Rahul")
    create_task(client, "M001", "Two", "John")
    create_task(client, "M001", "Three", "Sheba")
    assert previous(client, "John")[0]["task_count"] == 3
    client.delete("/api/tasks/T002", headers=as_person("Sheba"))
    assert previous(client, "John")[0]["task_count"] == 2


def test_is_creator_reflects_the_viewer(client):
    create_meeting(client)
    assert previous(client, "sheba")[0]["is_creator"] is True
    assert previous(client, "Rahul")[0]["is_creator"] is False


def test_empty_for_someone_with_no_meetings(client):
    create_meeting(client)
    assert previous(client, "Priya") == []
