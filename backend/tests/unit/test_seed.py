import datetime as dt

from fastapi.testclient import TestClient

from app.config import Settings, load_settings
from app.main import create_app
from app.models.domain import TaskStatus
from app.store.memory_store import InMemoryStore
from app.store.seed import seed_demo_data
from tests.conftest import as_person


def test_seed_loads_mockup_meetings_and_tasks():
    store = InMemoryStore()
    seed_demo_data(store)
    assert [m.title for m in store.list_meetings()] == [
        "Project Discussion",
        "Sprint Planning",
        "Design Review",
    ]
    tasks = store.list_tasks()
    assert len(tasks) == 7
    statuses = {t.title: t.status for t in tasks}
    assert statuses["Design document"] is TaskStatus.IN_PROGRESS
    assert statuses["Review presentation"] is TaskStatus.COMPLETED


def test_seed_dates_follow_the_current_month():
    store = InMemoryStore()
    seed_demo_data(store, today=dt.date(2027, 1, 15))
    assert [m.date for m in store.list_meetings()] == [
        dt.date(2027, 1, 10),
        dt.date(2027, 1, 7),
        dt.date(2026, 12, 28),
    ]


def test_app_seeds_only_when_flag_is_set():
    seeded = TestClient(create_app(store=InMemoryStore(), settings=Settings(seed_demo_data=True)))
    empty = TestClient(create_app(store=InMemoryStore(), settings=Settings()))
    assert len(seeded.get("/api/me/tasks", headers=as_person("Rahul")).json()) == 4
    assert empty.get("/api/me/tasks", headers=as_person("Rahul")).json() == []


def test_seed_flag_parsing(monkeypatch):
    monkeypatch.setenv("SEED_DEMO_DATA", "true")
    assert load_settings().seed_demo_data is True
    monkeypatch.setenv("SEED_DEMO_DATA", "false")
    assert load_settings().seed_demo_data is False
    monkeypatch.delenv("SEED_DEMO_DATA")
    assert load_settings().seed_demo_data is False


def test_wildcard_cors_origin_is_ignored(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "*, https://mat.vercel.app/ ")
    assert load_settings().cors_origins == ["https://mat.vercel.app"]
