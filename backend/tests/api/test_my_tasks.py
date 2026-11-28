from tests.conftest import as_person, assert_error, create_meeting, create_task


def my_tasks(client, person):
    response = client.get("/api/me/tasks", headers=as_person(person))
    assert response.status_code == 200, response.text
    return response.json()


def test_returns_only_the_callers_tasks_across_meetings(client):
    create_meeting(client, title="Project Discussion", date="2026-09-10")  # M001
    create_meeting(
        client, creator="Rahul", title="Sprint Planning", date="2026-09-07", attendees=["Rahul"]
    )  # M002
    create_task(client, "M001", "Prepare presentation", "Rahul")  # T001
    create_task(client, "M001", "Design document", "Sheba")  # T002
    create_task(client, "M001", "Review presentation", "John")  # T003
    create_task(client, "M002", "Book meeting room", "Rahul", creator="Rahul")  # T004

    rahul = my_tasks(client, "  RAHUL ")
    assert [t["id"] for t in rahul] == ["T004", "T001"]  # meeting date ascending
    assert rahul[0] == {
        "id": "T004",
        "title": "Book meeting room",
        "status": "todo",
        "meeting_id": "M002",
        "meeting_title": "Sprint Planning",
        "meeting_date": "2026-09-07",
    }
    assert [t["id"] for t in my_tasks(client, "sheba")] == ["T002"]
    assert [t["id"] for t in my_tasks(client, "John")] == ["T003"]


def test_tasks_in_the_same_meeting_keep_creation_order(client):
    create_meeting(client)
    create_task(client, "M001", "First", "Rahul")
    create_task(client, "M001", "Second", "Rahul")
    assert [t["title"] for t in my_tasks(client, "Rahul")] == ["First", "Second"]


def test_person_with_no_tasks_gets_empty_list(client):
    create_meeting(client)
    create_task(client, "M001", "Prepare presentation", "Rahul")
    assert my_tasks(client, "Priya") == []


def test_reassigned_and_deleted_tasks_leave_my_tasks(client):
    create_meeting(client)
    create_task(client, "M001", "Prepare presentation", "Rahul")
    create_task(client, "M001", "Second", "Rahul")
    client.patch("/api/tasks/T001", json={"assignee": "John"}, headers=as_person("Sheba"))
    client.delete("/api/tasks/T002", headers=as_person("Sheba"))
    assert my_tasks(client, "Rahul") == []
    assert [t["id"] for t in my_tasks(client, "John")] == ["T001"]


def test_my_tasks_requires_person(client):
    assert_error(client.get("/api/me/tasks"), 400, "INVALID_PERSON_NAME")
