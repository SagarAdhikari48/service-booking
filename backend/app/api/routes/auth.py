from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.api.deps import CurrentUser, DbSession
from app.schemas.user import LoginRequest, RefreshRequest, TokenResponse, UserCreate, UserRead
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: DbSession):
    """Create a new customer account."""
    return auth_service.register_user(db, data)


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: DbSession):
    """Log in with email + password (JSON). Returns access and refresh tokens."""
    user = auth_service.authenticate(db, data.email, data.password)
    return auth_service.issue_tokens(user)


@router.post("/token", response_model=TokenResponse)
def login_form(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbSession):
    """OAuth2 form login, used by the Swagger 'Authorize' button (username = email)."""
    user = auth_service.authenticate(db, form.username, form.password)
    return auth_service.issue_tokens(user)


@router.post("/refresh", response_model=TokenResponse)
def refresh(data: RefreshRequest, db: DbSession):
    """Exchange a valid refresh token for a new token pair."""
    return auth_service.refresh_tokens(db, data.refresh_token)


@router.get("/me", response_model=UserRead)
def me(user: CurrentUser):
    """Return the logged-in user's profile."""
    return user