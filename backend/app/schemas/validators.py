from typing import Optional


def validate_safe_url(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    lowered = cleaned.lower()
    if lowered.startswith(("https://", "http://", "/images/", "/uploads/")):
        return cleaned
    raise ValueError("URL must start with https://, http://, /images/, or /uploads/.")
