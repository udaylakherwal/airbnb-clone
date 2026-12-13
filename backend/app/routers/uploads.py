import secrets
from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile, status

from app.core.config import settings
from app.core.exceptions import BadRequestError
from app.core.security import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/uploads", tags=["uploads"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}


def _has_valid_image_signature(data: bytes, ext: str) -> bool:
    if ext in {".jpg", ".jpeg"}:
        return data.startswith(b"\xff\xd8\xff")
    if ext == ".png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == ".webp":
        return len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


@router.post("", status_code=status.HTTP_201_CREATED)
async def upload_image(
    file: UploadFile = File(...),
    _current_user: User = Depends(get_current_user),
) -> dict:
    if not file.filename:
        raise BadRequestError("Missing filename.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS or (
        file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES
    ):
        raise BadRequestError("Only JPG, PNG, and WEBP image uploads are supported.")

    data = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(data) == 0:
        raise BadRequestError("Uploaded file is empty.")
    if len(data) > max_bytes:
        raise BadRequestError(f"Image size must be under {settings.MAX_UPLOAD_SIZE_MB} MB.")
    if not _has_valid_image_signature(data, ext):
        raise BadRequestError("File content does not match a valid JPG, PNG, or WEBP image.")

    upload_dir = settings.resolved_upload_dir
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{secrets.token_hex(12)}{ext}"
    target_path = upload_dir / safe_name
    target_path.write_bytes(data)

    return {"url": f"/uploads/{safe_name}", "filename": safe_name}
