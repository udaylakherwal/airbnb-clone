from typing import Optional
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.core.security import (
    clear_auth_cookie,
    create_access_token,
    get_current_user,
    get_optional_current_user,
    hash_password,
    set_auth_cookie,
    verify_password,
)
from app.models.user import User
from app.schemas.user import AuthResponse, DemoLoginIn, UserLoginIn, UserOut, UserRegisterIn

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _issue_auth_response(user: User, response: Response) -> AuthResponse:
    token = create_access_token(user.id, user.email)
    set_auth_cookie(response, token)
    return AuthResponse(user=UserOut.model_validate(user), access_token=token)


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegisterIn, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    email = payload.email.strip().lower()
    existing = db.scalars(select(User).where(User.email == email)).first()
    if existing:
        raise ConflictError("An account with this email already exists.", code="EMAIL_EXISTS")

    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        is_host=payload.is_host,
        avatar_url=f"https://api.dicebear.com/9.x/initials/svg?seed={payload.name.strip().replace(' ', '+')}",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _issue_auth_response(user, response)


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLoginIn, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    email = payload.email.strip().lower()
    user = db.scalars(select(User).where(User.email == email)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password.", code="INVALID_CREDENTIALS")
    return _issue_auth_response(user, response)


@router.post("/demo-login", response_model=AuthResponse)
def demo_login(payload: DemoLoginIn, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    target_email = "host@airbnb.demo" if payload.role == "host" else "guest@airbnb.demo"
    user = db.scalars(select(User).where(User.email == target_email)).first()
    if not user:
        raise NotFoundError("Demo account is not seeded yet.")
    return _issue_auth_response(user, response)


@router.post("/logout")
def logout(response: Response) -> dict:
    clear_auth_cookie(response)
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)


@router.get("/session")
def session_status(
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> dict:
    return {
        "authenticated": current_user is not None,
        "user": UserOut.model_validate(current_user) if current_user else None,
    }
