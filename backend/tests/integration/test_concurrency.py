"""The single lock-guarded store stays consistent under concurrent writes (research R6)."""

import datetime as dt
import statistics
import time
from concurrent.futures import ThreadPoolExecutor

from app.models.names import to_person
from app.services.meeting_service import MeetingService
from app.services.task_service import TaskService
from app.store.memory_store import InMemoryStore
from tests.conftest import as_person, create_meeting, create_task

SHEBA = to_person("Sheba")


def test_parallel_task_creation_keeps_every_task_with_unique_ids():
    store = InMemoryStore()
    MeetingService(store).create(SHEBA, "Busy", dt.date(2026, 9, 10), ["Sheba", "Rahul"])
    service = TaskService(store)

    def create(index: int) -> str:
        return service.create(SHEBA, "M001", f"Task {index}", "Rahul").id

    with ThreadPoolExecutor(max_workers=50) as pool:
        ids = list(pool.map(create, range(50)))

    assert len(ids) == 50
    assert len(set(ids)) == 50
    assert sorted(ids) == [f"T{n:03d}" for n in range(1, 51)]
    assert store.count_tasks_for_meeting("M001") == 50


def test_parallel_requests_through_the_api(client):
    create_meeting(client)

    def add(index: int) -> int:
        response = client.post(
            "/api/meetings/M001/tasks",
            json={"title": f"Task {index}", "assignee": "Rahul"},
            headers=as_person("Sheba"),
        )
        return response.status_code

    with ThreadPoolExecutor(max_workers=10) as pool:
        codes = list(pool.map(add, range(30)))

    assert codes == [201] * 30
    detail = client.get("/api/meetings/M001", headers=as_person("Sheba")).json()
    assert detail["task_count"] == 30
    assert len({task["id"] for task in detail["tasks"]}) == 30


def test_read_endpoints_p95_under_100ms(client):
    """Plan performance goal: server-side handling p95 < 100 ms at MVP scale."""
    for index in range(20):
        create_meeting(client, title=f"Meeting {index}", date=f"2026-09-{index + 1:02d}")
    for index in range(40):
        create_task(client, f"M{index % 20 + 1:03d}", f"Task {index}", "Rahul")

    durations = []
    headers = as_person("Rahul")
    for index in range(200):
        path = "/api/me/tasks" if index % 2 else f"/api/meetings/M{index % 20 + 1:03d}"
        started = time.perf_counter()
        assert client.get(path, headers=headers).status_code == 200
        durations.append(time.perf_counter() - started)

    p95 = statistics.quantiles(durations, n=20)[18]
    assert p95 < 0.1, f"p95 was {p95 * 1000:.1f} ms"
