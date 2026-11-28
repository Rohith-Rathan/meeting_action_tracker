"""Field rules shared by request schemas and services (data-model.md §5, rules B2/B3/B6)."""

TITLE_MAX_LENGTH = 120
MAX_ATTENDEES = 50


def clean_title(raw: str) -> str:
    """Return the trimmed title, or raise ValueError with a readable message."""
    cleaned = raw.strip()
    if not cleaned:
        raise ValueError("Title is required.")
    if len(cleaned) > TITLE_MAX_LENGTH:
        raise ValueError(f"Title must be at most {TITLE_MAX_LENGTH} characters.")
    return cleaned
