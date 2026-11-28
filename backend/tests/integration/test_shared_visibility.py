"""Two people, two sessions, one backend instance: shared data must be visible (FR-032)."""

from fastapi.testclient import TestClient

from tests.conftest import as_person, assert_error


def test_meeting_created_by_one_person_is_visible_to_attendees_only(app):
    sheba_device = TestClient(app)
    rahul_device = TestClient(app)
    john_device = TestClient(app)
    priya_device = TestClient(app)

    created = sheba_device.post(
        "/api/meetings",
        json={
            "title": "Project Discussion",
            "date": "2026-09-10",
            "attendees": ["Sheba", "Rahul", "John"],
        },
        headers=as_person("Sheba"),
    )
    assert created.status_code == 201
    meeting_id = created.json()["id"]
    september = {"from": "2026-09-01", "to": "2026-09-30"}

    for device, name in [(rahul_device, "rahul"), (john_device, "John")]:
        calendar = device.get("/api/meetings", params=september, headers=as_person(name))
        assert [m["id"] for m in calendar.json()] == [meeting_id], name

    priya_calendar = priya_device.get("/api/meetings", params=september, headers=as_person("Priya"))
    assert priya_calendar.json() == []
    assert_error(
        priya_device.get(f"/api/meetings/{meeting_id}", headers=as_person("Priya")),
        404,
        "MEETING_NOT_FOUND",
    )
