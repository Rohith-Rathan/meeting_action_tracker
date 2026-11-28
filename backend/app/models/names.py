"""The single name implementation for the whole backend (Principle VI, research R2).

Names are the only identity in MAT. Two names refer to the same person when their keys match:
leading/trailing spaces and repeated inner spaces are ignored, and letter case is ignored.
"""

from app.models.domain import Person

NAME_MAX_LENGTH = 50


def clean_display_name(raw: str) -> str:
    """Trim the name and collapse runs of whitespace to single spaces (Person.display_name)."""
    return " ".join(raw.split())


def normalize_name(raw: str) -> str:
    """Return the comparison key for a name (Person.key)."""
    return clean_display_name(raw).casefold()


def validate_display_name(raw: str) -> str:
    """Return the cleaned display name, or raise ValueError with a readable message."""
    cleaned = clean_display_name(raw)
    if not cleaned:
        raise ValueError("Name is required.")
    if len(cleaned) > NAME_MAX_LENGTH:
        raise ValueError(f"Name must be at most {NAME_MAX_LENGTH} characters.")
    return cleaned


def to_person(raw: str) -> Person:
    """Build a Person from raw input, raising ValueError when the name is invalid."""
    display_name = validate_display_name(raw)
    return Person(display_name=display_name, key=display_name.casefold())
