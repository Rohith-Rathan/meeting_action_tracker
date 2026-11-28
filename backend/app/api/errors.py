"""Map every error to the single ErrorResponse shape (Principle V, research R7)."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.schemas.common import ErrorResponse
from app.services.exceptions import (
    DomainError,
    FieldError,
    Forbidden,
    InvalidPerson,
    NotFound,
    ValidationFailed,
)

logger = logging.getLogger("mat.api")

_STATUS_BY_ERROR: dict[type[DomainError], int] = {
    InvalidPerson: 400,
    Forbidden: 403,
    NotFound: 404,
    ValidationFailed: 422,
}

_LOCATION_PREFIXES = {"body", "query", "path", "header"}

_HTTP_CODES = {404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED"}

_DESCRIPTIONS = {
    400: "Missing or invalid X-Person-Name header",
    403: "The caller may not perform this action",
    404: "Not found, or not visible to the caller",
    422: "Validation failed",
}


def error_responses(*status_codes: int) -> dict[int | str, dict[str, Any]]:
    """OpenAPI `responses=` entry documenting the shared error body for each status."""
    return {
        code: {"model": ErrorResponse, "description": _DESCRIPTIONS.get(code, "Error")}
        for code in status_codes
    }


def _error_json(
    status_code: int, code: str, message: str, details: list[FieldError] | None = None
) -> JSONResponse:
    body: dict[str, Any] = {"code": code, "message": message}
    if details:
        body["details"] = [{"field": d.field, "message": d.message} for d in details]
    return JSONResponse(status_code=status_code, content={"error": body})


def _clean_pydantic_message(message: str) -> str:
    prefix = "Value error, "
    return message[len(prefix) :] if message.startswith(prefix) else message


async def domain_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, DomainError)
    status_code = next(
        (status for cls, status in _STATUS_BY_ERROR.items() if isinstance(exc, cls)), 400
    )
    return _error_json(status_code, exc.code, exc.message, exc.details)


async def validation_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, RequestValidationError)
    details: list[FieldError] = []
    for error in exc.errors():
        location = [str(part) for part in error.get("loc", ()) if part not in _LOCATION_PREFIXES]
        details.append(
            FieldError(
                field=".".join(location) or "request",
                message=_clean_pydantic_message(str(error.get("msg", "Invalid value"))),
            )
        )
    message = details[0].message if len(details) == 1 else "Some fields are invalid."
    return _error_json(422, "VALIDATION_ERROR", message, details)


async def http_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, StarletteHTTPException)
    code = _HTTP_CODES.get(exc.status_code, "HTTP_ERROR")
    return _error_json(exc.status_code, code, str(exc.detail))


async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled error on %s %s", request.method, request.url.path, exc_info=exc)
    return _error_json(500, "INTERNAL_ERROR", "Something went wrong. Please try again.")


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(DomainError, domain_error_handler)
    app.add_exception_handler(RequestValidationError, validation_error_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(Exception, unhandled_error_handler)
