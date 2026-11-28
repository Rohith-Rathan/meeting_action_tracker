import pytest

from tests.conftest import as_person, assert_error, create_meeting, create_task


@pytest.fixture
def meeting(client):
    return create_meeting(client)  # Sheba creates M001 with Sheba, Rahul, John


def post_task(client, body, person="Sheba", meeting_id="M001"):
    return client.post(f"/api/meetings/{meeting_id}/tasks", json=body, headers=as_person(person))


# --- POST /api/meetings/{id}/tasks ---------------------------------------------------------


def test_creator_adds_task_defaulting_to_todo(client, meeting):
    response = post_task(client, {"title": " Prepare presentation ", "assignee": "Rahul"})
    assert response.status_code == 201
    task = response.json()
    assert task["id"] == "T001"
    assert task["meeting_id"] == "M001"
    assert task["title"] == "Prepare presentation"
    assert task["assignee"] == "Rahul"
    assert task["status"] == "todo"
    assert task["can_update_status"] is False  # Sheba is not the assignee


def test_assignee_is_stored_with_the_attendee_spelling(client, meeting):
    task = create_task(client, "M001", "Prepare presentation", "  rAHul ")
    assert task["assignee"] == "Rahul"


def test_creator_can_assign_to_themselves(client, meeting):
    task = create_task(client, "M001", "Design document", "sheba")
    assert task["assignee"] == "Sheba"
    assert task["can_update_status"] is True


def test_non_creator_attendee_cannot_add_tasks(client, meeting):
    response = post_task(client, {"title": "Sneaky", "assignee": "Rahul"}, person="Rahul")
    assert_error(response, 403, "NOT_MEETING_CREATOR")


def test_non_attendee_gets_not_found(client, meeting):
    response = post_task(client, {"title": "Sneaky", "assignee": "Rahul"}, person="Priya")
    assert_error(response, 404, "MEETING_NOT_FOUND")


def test_unknown_meeting_is_not_found(client, meeting):
    response = post_task(client, {"title": "Task", "assignee": "Rahul"}, meeting_id="M999")
    assert_error(response, 404, "MEETING_NOT_FOUND")


def test_assignee_must_be_an_attendee(client, meeting):
    response = post_task(client, {"title": "Task", "assignee": "Priya"})
    error = assert_error(response, 422, "ASSIGNEE_NOT_ATTENDEE")
    assert error["details"][0]["field"] == "assignee"


def test_creator_who_left_the_attendee_list_cannot_be_assigned(client):
    create_meeting(client, creator="Sheba", attendees=["Rahul"])
    response = post_task(client, {"title": "Task", "assignee": "Sheba"})
    assert_error(response, 422, "ASSIGNEE_NOT_ATTENDEE")


@pytest.mark.parametrize(
    "body",
    [
        {"assignee": "Rahul"},
        {"title": "   ", "assignee": "Rahul"},
        {"title": "x" * 121, "assignee": "Rahul"},
        {"title": "Task"},
        {"title": "Task", "assignee": ""},
        {"title": "Task", "assignee": "Rahul", "status": "completed"},
    ],
)
def test_invalid_task_input_is_rejected(client, meeting, body):
    assert_error(post_task(client, body), 422, "VALIDATION_ERROR")


def test_task_appears_in_meeting_detail_and_counts(client, meeting):
    create_task(client, "M001", "Prepare presentation", "Rahul")
    create_task(client, "M001", "Review presentation", "John")
    detail = client.get("/api/meetings/M001", headers=as_person("John")).json()
    assert [t["title"] for t in detail["tasks"]] == ["Prepare presentation", "Review presentation"]
    assert detail["task_count"] == 2
    assert [t["can_update_status"] for t in detail["tasks"]] == [False, True]


# --- PATCH /api/tasks/{id} -----------------------------------------------------------------


def patch_task(client, body, person="Sheba", task_id="T001"):
    return client.patch(f"/api/tasks/{task_id}", json=body, headers=as_person(person))


def test_creator_edits_title_and_assignee(client, meeting):
    create_task(client, "M001", "Prepare presentation", "Rahul")
    response = patch_task(client, {"title": "Prepare slides"})
    assert response.status_code == 200
    assert response.json()["title"] == "Prepare slides"
    response = patch_task(client, {"assignee": "john"})
    assert response.json()["assignee"] == "John"
    assert response.json()["title"] == "Prepare slides"
    assert response.json()["status"] == "todo"


def test_edit_requires_at_least_one_field(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    assert_error(patch_task(client, {}), 422, "VALIDATION_ERROR")
    assert_error(patch_task(client, {"title": None, "assignee": None}), 422, "VALIDATION_ERROR")


def test_edit_rejects_status_and_unknown_fields(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    assert_error(patch_task(client, {"status": "completed"}), 422, "VALIDATION_ERROR")
    assert_error(patch_task(client, {"meeting_id": "M002"}), 422, "VALIDATION_ERROR")


def test_non_creator_cannot_edit(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    assert_error(
        patch_task(client, {"title": "Mine now"}, person="Rahul"), 403, "NOT_MEETING_CREATOR"
    )


def test_edit_to_non_attendee_is_rejected(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    assert_error(patch_task(client, {"assignee": "Priya"}), 422, "ASSIGNEE_NOT_ATTENDEE")


def test_edit_unknown_or_hidden_task_is_not_found(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    assert_error(patch_task(client, {"title": "x"}, task_id="T999"), 404, "TASK_NOT_FOUND")
    assert_error(patch_task(client, {"title": "x"}, person="Priya"), 404, "TASK_NOT_FOUND")


# --- DELETE /api/tasks/{id} ----------------------------------------------------------------


def test_creator_deletes_task(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    response = client.delete("/api/tasks/T001", headers=as_person("Sheba"))
    assert response.status_code == 204
    assert response.content == b""
    detail = client.get("/api/meetings/M001", headers=as_person("Sheba")).json()
    assert detail["tasks"] == []
    assert detail["task_count"] == 0
    assert_error(
        client.delete("/api/tasks/T001", headers=as_person("Sheba")), 404, "TASK_NOT_FOUND"
    )


def test_non_creator_cannot_delete(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    response = client.delete("/api/tasks/T001", headers=as_person("Rahul"))
    assert_error(response, 403, "NOT_MEETING_CREATOR")
    assert len(client.get("/api/meetings/M001", headers=as_person("Sheba")).json()["tasks"]) == 1


def test_delete_hidden_task_is_not_found(client, meeting):
    create_task(client, "M001", "Task", "Rahul")
    response = client.delete("/api/tasks/T001", headers=as_person("Priya"))
    assert_error(response, 404, "TASK_NOT_FOUND")
