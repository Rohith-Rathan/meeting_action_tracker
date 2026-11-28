"""Domain exceptions raised by services (research R7). No FastAPI imports (Principle III).

The API layer (app/api/errors.py) maps each subclass to an HTTP status and the shared
ErrorResponse body.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class FieldError:
    field: str
    message: str


class DomainError(Exception):
    def __init__(self, code: str, message: str, details: list[FieldError] | None = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.details = details or []


class InvalidPerson(DomainError):
    """The acting name is missing or invalid (400)."""


class NotFound(DomainError):
    """The target doesn't exist or isn't visible to the caller (404)."""


class Forbidden(DomainError):
    """The caller can see the target but may not perform the action (403)."""


class ValidationFailed(DomainError):
    """The request breaks a business validation rule (422)."""
