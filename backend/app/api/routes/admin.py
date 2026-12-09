from datetime import date
from typing import Literal

from fastapi import APIRouter

from app.api.deps import AdminUser, DbSession, PaginationDep
from app.models import BookingStatus
from app.schemas.booking import AdminStats, BookingRead, BookingStatusUpdate
from app.schemas.common import Page
from app.services import booking_service

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats", response_model=AdminStats)
def stats(db: DbSession, _: AdminUser):
    """Counts for the admin dashboard."""
    return booking_service.admin_stats(db)


@router.get("/bookings", response_model=Page[BookingRead])
def list_all_bookings(
    db: DbSession,
    _: AdminUser,
    pagination: PaginationDep,
    status_filter: BookingStatus | None = None,
    service_id: int | None = None,
    customer_id: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    sort_by: Literal["scheduled_at", "created_at", "status"] = "scheduled_at",
    order: Literal["asc", "desc"] = "desc",
):
    """All bookings with filters by status, date range, service and customer."""
    return booking_service.list_bookings(
        db,
        page=pagination.page,
        size=pagination.size,
        status=status_filter,
        service_id=service_id,
        customer_id=customer_id,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
    )


@router.get("/bookings/{booking_id}", response_model=BookingRead)
def get_booking(booking_id: int, db: DbSession, admin: AdminUser):
    """Any booking's full details."""
    return booking_service.get_booking(db, booking_id, user=admin)


@router.patch("/bookings/{booking_id}/status", response_model=BookingRead)
def update_booking_status(booking_id: int, data: BookingStatusUpdate, db: DbSession, admin: AdminUser):
    """Move a booking through its lifecycle. Invalid transitions return 422."""
    return booking_service.update_status(db, booking_id, data.status, admin=admin)