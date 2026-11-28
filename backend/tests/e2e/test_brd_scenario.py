"""BRD §19 end-to-end scenario — the MVP's single most important acceptance test (release gate).

Follows contracts/rest-api.md "Example: BRD §19 sequence". Each person uses their own client,
as if on separate devices, against one shared backend instance.
"""

from fastapi.testclient import TestClient

from tests.conftest import as_person


def test_brd_end_to_end_scenario(app):
    sheba = TestClient(app, headers=as_person("Sheba"))
    rahul = TestClient(app, headers=as_person("Rahul"))
    priya = TestClient(app, headers=as_person("Priya"))

    # Sheba opens MAT and enters her name.
    assert sheba.get("/api/me").json() == {"name": "Sheba", "key": "sheba"}

    # She creates "Project Discussion" on 10 September 2026 with Sheba, Rahul and John.
    created = sheba.post(
        "/api/meetings",
        json={
            "title": "Project Discussion",
            "date": "2026-09-10",
            "attendees": ["Sheba", "Rahul", "John"],
        },
    )
    assert created.status_code == 201
    meeting = created.json()
    assert meeting["id"] == "M001"
    assert meeting["can_manage_tasks"] is True

    # She adds three tasks: one for Rahul, one for herself, one for John.
    for title, assignee, task_id in [
        ("Prepare presentation", "Rahul", "T001"),
        ("Design document", "Sheba", "T002"),
        ("Review presentation", "John", "T003"),
    ]:
        task = sheba.post("/api/meetings/M001/tasks", json={"title": title, "assignee": assignee})
        assert task.status_code == 201
        assert task.json()["id"] == task_id
        assert task.json()["status"] == "todo"

    # Rahul later enters his name and sees the meeting on his calendar (he's an attendee).
    calendar = rahul.get("/api/meetings", params={"from": "2026-09-01", "to": "2026-09-30"})
    assert [m["id"] for m in calendar.json()] == ["M001"]

    # In My Tasks he sees only his own task, under To Do.
    my_tasks = rahul.get("/api/me/tasks").json()
    assert [(t["id"], t["title"], t["status"]) for t in my_tasks] == [
        ("T001", "Prepare presentation", "todo")
    ]

    # He moves it to In Progress, then to Completed.
    assert rahul.put("/api/tasks/T001/status", json={"status": "in_progress"}).status_code == 200
    done = rahul.put("/api/tasks/T001/status", json={"status": "completed"})
    assert done.status_code == 200
    assert done.json()["status"] == "completed"

    # Sheba can't change Rahul's task status — only the assignee can.
    forbidden = sheba.put("/api/tasks/T001/status", json={"status": "todo"})
    assert forbidden.status_code == 403
    assert forbidden.json()["error"]["code"] == "NOT_TASK_ASSIGNEE"

    # Sheba opens the meeting and sees Rahul's task as Completed.
    detail = sheba.get("/api/meetings/M001").json()
    statuses = {t["id"]: t["status"] for t in detail["tasks"]}
    assert statuses == {"T001": "completed", "T002": "todo", "T003": "todo"}

    # Priya is not an attendee: the meeting doesn't exist for her.
    hidden = priya.get("/api/meetings/M001")
    assert hidden.status_code == 404
    assert hidden.json()["error"]["code"] == "MEETING_NOT_FOUND"

    # The meeting remains available under Previous Meetings.
    previous = sheba.get("/api/meetings").json()
    assert [(m["id"], m["task_count"]) for m in previous] == [("M001", 3)]
