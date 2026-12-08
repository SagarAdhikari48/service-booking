from decimal import Decimal
from typing import Annotated, Literal

from fastapi import APIRouter, Query, status

from app.api.deps import AdminUser, DbSession, OptionalUser, PaginationDep
from app.models import UserRole
from app.schemas.common import Message, Page
from app.schemas.service import ServiceCreate, ServiceRead, ServiceUpdate
from app.services import service_service

router = APIRouter(prefix="/services", tags=["Services"])


@router.get("", response_model=Page[ServiceRead])
def list_services(
    db: DbSession,
    user: OptionalUser,
    pagination: PaginationDep,
    q: Annotated[str | None, Query(max_length=100, description="Search name/description")] = None,
    category: str | None = None,
    min_price: Annotated[Decimal | None, Query(ge=0)] = None,
    max_price: Annotated[Decimal | None, Query(ge=0)] = None,
    include_inactive: Annotated[bool, Query(description="Admins only")] = False,
    sort_by: Literal["name", "price", "created_at", "duration_minutes"] = "created_at",
    order: Literal["asc", "desc"] = "desc",
):
    """Browse services. Public. Inactive services are visible to admins only."""
    is_admin = bool(user and user.role == UserRole.ADMIN)
    return service_service.list_services(
        db,
        page=pagination.page,
        size=pagination.size,
        q=q,
        category=category,
        min_price=min_price,
        max_price=max_price,
        include_inactive=include_inactive and is_admin,
        sort_by=sort_by,
        order=order,
    )


@router.get("/categories", response_model=list[str])
def list_categories(db: DbSession):
    """Distinct categories of active services (for filter dropdowns)."""
    return service_service.list_categories(db)


@router.get("/{service_id}", response_model=ServiceRead)
def get_service(service_id: int, db: DbSession, user: OptionalUser):
    is_admin = bool(user and user.role == UserRole.ADMIN)
    return service_service.get_service(db, service_id, include_inactive=is_admin)


@router.post("", response_model=ServiceRead, status_code=status.HTTP_201_CREATED)
def create_service(data: ServiceCreate, db: DbSession, _: AdminUser):
    return service_service.create_service(db, data)


@router.patch("/{service_id}", response_model=ServiceRead)
def update_service(service_id: int, data: ServiceUpdate, db: DbSession, _: AdminUser):
    """Partial update: price, availability (is_active), details."""
    return service_service.update_service(db, service_id, data)


@router.delete("/{service_id}", response_model=Message)
def delete_service(service_id: int, db: DbSession, _: AdminUser):
    """Deletes the service, or deactivates it if bookings reference it."""
    outcome = service_service.delete_service(db, service_id)
    return Message(message=f"Service {outcome}")