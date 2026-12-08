from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import func, or_, select

from app.api.deps import AdminUser, DbSession, PaginationDep
from app.models import User, UserRole
from app.schemas.common import Page
from app.schemas.user import UserRead

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=Page[UserRead])
def list_users(
    db: DbSession,
    _: AdminUser,
    pagination: PaginationDep,
    q: Annotated[str | None, Query(max_length=100)] = None,
    role: UserRole | None = None,
):
    """List users (admin only), searchable by name/email."""
    stmt = select(User)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(User.email.ilike(like), User.full_name.ilike(like)))
    if role:
        stmt = stmt.where(User.role == role)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    stmt = stmt.order_by(User.created_at.desc(), User.id.desc())
    stmt = stmt.offset((pagination.page - 1) * pagination.size).limit(pagination.size)
    items = [UserRead.model_validate(u) for u in db.scalars(stmt)]
    return Page[UserRead].create(items, total, pagination.page, pagination.size)