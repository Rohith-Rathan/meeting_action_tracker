"""Runtime settings read once from environment variables (Principle X, research R14)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field

DEFAULT_DEV_ORIGINS = ("http://localhost:5173", "http://127.0.0.1:5173")


def _parse_origins(raw: str | None) -> list[str]:
    origins = [origin.strip().rstrip("/") for origin in (raw or "").split(",")]
    origins = [origin for origin in origins if origin and origin != "*"]
    return origins or list(DEFAULT_DEV_ORIGINS)


def _parse_bool(raw: str | None) -> bool:
    return (raw or "").strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    cors_origins: list[str] = field(default_factory=lambda: list(DEFAULT_DEV_ORIGINS))
    cors_origin_regex: str | None = None
    seed_demo_data: bool = False


def load_settings() -> Settings:
    """Read CORS_ORIGINS, CORS_ORIGIN_REGEX and SEED_DEMO_DATA. A wildcard origin is ignored."""
    return Settings(
        cors_origins=_parse_origins(os.getenv("CORS_ORIGINS")),
        cors_origin_regex=(os.getenv("CORS_ORIGIN_REGEX") or "").strip() or None,
        seed_demo_data=_parse_bool(os.getenv("SEED_DEMO_DATA")),
    )
