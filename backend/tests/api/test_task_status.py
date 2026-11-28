import pytest

from tests.conftest import as_person, assert_error, create_meeting, create_task


@pytest.fixture
def task(client):
    create_meeting(client)  # Sheba creates M001 with Sheba, Rahul, John
    return create_task(client, "M001", "Prepare presentation", "Rahul")  # T001


def put_status(client, status, person="Rahul", task_id="T001"):
    return client.put(
        f"/api/tasks/{task_id}/status", json={"status": status}, headers=as_person(person)
    )


@pytest.mark.parametrize(
    "path",
    [
        ["in_progress", "completed"],
        ["completed"],
        ["completed", "in_progress", "todo"],  # backwards moves are allowed
        ["in_progress", "todo", "completed"],
    ],
)
def test_assignee_can_make_any_transition(client, task, path):
    for status in path:
        response = put_status(client, status, person=" rahul ")
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["status"] == status
        assert body["can_update_status"] is True


def test_setting_same_status_is_idempotent(client, task):
    first = put_status(client, "todo")
    assert first.status_code == 200
    assert first.json()["status"] == "todo"


def test_meeting_creator_who_is_not_assignee_is_forbidden(client, task):
    assert_error(put_status(client, "completed", person="Sheba"), 403, "NOT_TASK_ASSIGNEE")


def test_other_attendee_is_forbidden(client, task):
    assert_error(put_status(client, "completed", person="John"), 403, "NOT_TASK_ASSIGNEE")
    detail = client.get("/api/meetings/M001", headers=as_person("Sheba")).json()
    assert detail["tasks"][0]["status"] == "todo"


def test_non_attendee_gets_not_found(client, task):
    assert_error(put_status(client, "completed", person="Priya"), 404, "TASK_NOT_FOUND")


def test_unknown_task_is_not_found(client, task):
    assert_error(put_status(client, "completed", task_id="T999"), 404, "TASK_NOT_FOUND")


@pytest.mark.parametrize("status", ["To Do", "pending", "TODO", "done", "", None, 3])
def test_invalid_status_values_are_rejected(client, task, status):
    assert_error(put_status(client, status), 422, "VALIDATION_ERROR")


def test_missing_status_is_rejected(client, task):
    response = client.put("/api/tasks/T001/status", json={}, headers=as_person("Rahul"))
    assert_error(response, 422, "VALIDATION_ERROR")


def test_status_change_is_visible_to_others(client, task):
    put_status(client, "in_progress")
    detail = client.get("/api/meetings/M001", headers=as_person("John")).json()
    assert detail["tasks"][0]["status"] == "in_progress"
