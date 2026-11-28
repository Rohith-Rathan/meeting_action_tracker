from urllib.parse import quote

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.store.memory_store import InMemoryStore

TEST_ORIGIN = "http://localhost:5173"


def as_person(name: str) -> dict[str, str]:
    """Build the X-Person-Name header the way the frontend does (encodeURIComponent)."""
    return {"X-Person-Name": quote(name, safe="")}


@pytest.fixture
def store() -> InMemoryStore:
    return InMemoryStore()


@pytest.fixture
def app(store):
    return create_app(store=store, settings=Settings(cors_origins=[TEST_ORIGIN]))


@pytest.fixture
def client(app) -> TestClient:
    return TestClient(app)


def create_meeting(
    client,
    creator="Sheba",
    title="Project Discussion",
    date="2026-09-10",
    attendees=("Sheba", "Rahul", "John"),
):
    response = client.post(
        "/api/meetings",
        json={"title": title, "date": date, "attendees": list(attendees)},
        headers=as_person(creator),
    )
    assert response.status_code == 201, response.text
    return response.json()


def create_task(client, meeting_id, title, assignee, creator="Sheba"):
    response = client.post(
        f"/api/meetings/{meeting_id}/tasks",
        json={"title": title, "assignee": assignee},
        headers=as_person(creator),
    )
    assert response.status_code == 201, response.text
    return response.json()


def assert_error(response, status_code: int, code: str) -> dict:
    assert response.status_code == status_code, response.text
    body = response.json()
    assert set(body) == {"error"}
    assert body["error"]["code"] == code
    assert isinstance(body["error"]["message"], str) and body["error"]["message"]
    return body["error"]
