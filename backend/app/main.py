"""FastAPI application factory.

Run with a single worker only (constitution: one instance, one Uvicorn worker), because the
in-memory store is not shared across processes:

    uvicorn app.main:app --host 0.0.0.0 --port $PORT
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.errors import register_error_handlers
from app.api.routes import health, meetings, my_tasks, people, tasks
from app.config import Settings, load_settings
from app.store.memory_store import InMemoryStore
from app.store.seed import seed_demo_data


def create_app(store: InMemoryStore | None = None, settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    app = FastAPI(
        title="Meeting Action Tracker API",
        version="1.0.0",
        description=(
            "Shared meeting and task workspace. People identify themselves by name via the "
            "URI-encoded `X-Person-Name` header. This is identification, not authentication."
        ),
    )
    app.state.store = store if store is not None else InMemoryStore()
    if settings.seed_demo_data:
        seed_demo_data(app.state.store)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.cors_origin_regex,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-Person-Name"],
        expose_headers=["Location"],
        allow_credentials=False,
    )
    register_error_handlers(app)

    app.include_router(health.router)
    app.include_router(people.router)
    app.include_router(meetings.router)
    app.include_router(tasks.router)
    app.include_router(my_tasks.router)
    return app


app = create_app()
