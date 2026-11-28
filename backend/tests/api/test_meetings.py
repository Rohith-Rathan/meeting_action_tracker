import pytest

from tests.conftest import as_person, assert_error, create_meeting


def post_meeting(client, body, person="Sheba"):
    return client.post("/api/meetings", json=body, headers=as_person(person))


# --- POST /api/meetings ------------------------------------------------------------------------


def test_create_meeting_returns_201_detail_and_location(client):
    response = post_meeting(
        client,
        {"title": " Project Discussion ", "date": "2026-09-10", "attendees": ["Sheba", "Rahul"]},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["id"] == "M001"
    assert response.headers["location"] == "/api/meetings/M001"
    assert body["title"] == "Project Discussion"
    assert body["date"] == "2026-09-10"
    assert body["created_by"] == "Sheba"
    assert body["attendees"] == ["Sheba", "Rahul"]
    assert body["tasks"] == []
    assert body["task_count"] == 0
    assert body["is_creator"] is True
    assert body["can_manage_tasks"] is True


def test_creator_is_the_caller(client):
    body = create_meeting(client, creator="rahul ", attendees=["Rahul"])
    assert body["created_by"] == "rahul"


def test_attendees_are_deduplicated_by_key_keeping_first_spelling(client):
    body = create_meeting(client, attendees=["Rahul", "rahul", " RAHUL ", "John"])
    assert body["attendees"] == ["Rahul", "John"]


def test_meeting_with_no_attendees_is_allowed(client):
    body = create_meeting(client, attendees=[])
    assert body["attendees"] == []


def test_past_dates_are_allowed(client):
    assert create_meeting(client, date="2020-01-15")["date"] == "2020-01-15"


@pytest.mark.parametrize(
    ("body", "field"),
    [
        ({"date": "2026-09-10"}, "title"),
        ({"title": "   ", "date": "2026-09-10"}, "title"),
        ({"title": "x" * 121, "date": "2026-09-10"}, "title"),
        ({"title": "Sync"}, "date"),
        ({"title": "Sync", "date": "2026-02-30"}, "date"),
        ({"title": "Sync", "date": "10 September 2026"}, "date"),
        ({"title": "Sync", "date": "2026-09-10", "attendees": ["  "]}, "attendees.0"),
        ({"title": "Sync", "date": "2026-09-10", "attendees": ["y" * 51]}, "attendees.0"),
        (
            {"title": "Sync", "date": "2026-09-10", "attendees": [f"P{i}" for i in range(51)]},
            "attendees",
        ),
        ({"title": "Sync", "date": "2026-09-10", "created_by": "John"}, "created_by"),
    ],
)
def test_invalid_meeting_input_is_rejected(client, body, field):
    error = assert_error(post_meeting(client, body), 422, "VALIDATION_ERROR")
    assert field in [detail["field"] for detail in error["details"]]


def test_title_of_exactly_120_characters_is_accepted(client):
    assert create_meeting(client, title="x" * 120)["title"] == "x" * 120


def test_create_without_person_header_is_rejected(client):
    response = client.post("/api/meetings", json={"title": "Sync", "date": "2026-09-10"})
    assert_error(response, 400, "INVALID_PERSON_NAME")


# --- GET /api/meetings ---------------------------------------------------------------------------


def test_list_returns_only_meetings_visible_to_the_caller(client):
    create_meeting(client, creator="Sheba", title="Shared", attendees=["Rahul"])
    create_meeting(client, creator="John", title="Private", attendees=["John"])
    titles = [m["title"] for m in client.get("/api/meetings", headers=as_person("rahul")).json()]
    assert titles == ["Shared"]


def test_list_filters_by_inclusive_date_range(client):
    create_meeting(client, title="Aug 31", date="2026-08-31")
    create_meeting(client, title="Sep 1", date="2026-09-01")
    create_meeting(client, title="Sep 30", date="2026-09-30")
    create_meeting(client, title="Oct 1", date="2026-10-01")
    response = client.get(
        "/api/meetings",
        params={"from": "2026-09-01", "to": "2026-09-30"},
        headers=as_person("Sheba"),
    )
    assert response.status_code == 200
    assert sorted(m["title"] for m in response.json()) == ["Sep 1", "Sep 30"]


def test_list_summary_shape(client):
    create_meeting(client)
    summary = client.get("/api/meetings", headers=as_person("John")).json()[0]
    assert summary == {
        "id": "M001",
        "title": "Project Discussion",
        "date": "2026-09-10",
        "created_by": "Sheba",
        "attendees": ["Sheba", "Rahul", "John"],
        "task_count": 0,
        "is_creator": False,
    }


def test_list_rejects_from_after_to(client):
    response = client.get(
        "/api/meetings",
        params={"from": "2026-09-30", "to": "2026-09-01"},
        headers=as_person("Sheba"),
    )
    assert_error(response, 422, "VALIDATION_ERROR")


def test_list_rejects_invalid_date_query(client):
    response = client.get("/api/meetings", params={"from": "nope"}, headers=as_person("Sheba"))
    assert_error(response, 422, "VALIDATION_ERROR")


def test_list_requires_person(client):
    assert_error(client.get("/api/meetings"), 400, "INVALID_PERSON_NAME")


# --- GET /api/meetings/{id} ------------------------------------------------------------------


def test_detail_is_visible_to_creator_and_attendees(client):
    create_meeting(client)
    for person in ["Sheba", "rahul", " JOHN "]:
        response = client.get("/api/meetings/M001", headers=as_person(person))
        assert response.status_code == 200, person
    detail = client.get("/api/meetings/M001", headers=as_person("Rahul")).json()
    assert detail["is_creator"] is False
    assert detail["can_manage_tasks"] is False


def test_detail_is_hidden_from_non_attendees(client):
    create_meeting(client)
    response = client.get("/api/meetings/M001", headers=as_person("Priya"))
    error = assert_error(response, 404, "MEETING_NOT_FOUND")
    assert "Project Discussion" not in error["message"]


def test_unknown_meeting_is_not_found(client):
    assert_error(
        client.get("/api/meetings/M999", headers=as_person("Sheba")), 404, "MEETING_NOT_FOUND"
    )


def test_creator_who_removed_themselves_still_sees_the_meeting(client):
    create_meeting(client, creator="Sheba", attendees=["Rahul"])
    detail = client.get("/api/meetings/M001", headers=as_person("Sheba"))
    assert detail.status_code == 200
    assert detail.json()["can_manage_tasks"] is True
    assert len(client.get("/api/meetings", headers=as_person("Sheba")).json()) == 1
