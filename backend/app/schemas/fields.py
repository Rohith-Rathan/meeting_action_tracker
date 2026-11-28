"""Reusable Pydantic field types built on the shared model-layer rules (data-model.md §5)."""

from typing import Annotated

from pydantic import AfterValidator

from app.models.names import validate_display_name
from app.models.validation import clean_title

# Person.display_name rules: trimmed, inner spaces collapsed, 1–50 characters.
PersonName = Annotated[str, AfterValidator(validate_display_name)]

# MeetingRecord.title / TaskRecord.title rules: trimmed, 1–120 characters.
Title = Annotated[str, AfterValidator(clean_title)]
