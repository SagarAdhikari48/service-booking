from typing import Literal

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, CustomerUser, DbSession, PaginationDep
from app.models import BookingStatus
from app.schemas.booking import BookingCreate, BookingRead
from app.schemas.common import Page
from app.services import booking_service

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.post("", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
def create_booking(data: BookingCreate, db: DbSession, user: CustomerUser):
    """Create a booking (customers only). Rejects past times and overlapping slots."""
    return booking_service.create_booking(db, user, data)


@router.get("", response_model=Page[BookingRead])
def my_bookings(
    db: DbSession,
    user: CurrentUser,
    pagination: PaginationDep,
    status_filter: BookingStatus | None = None,
    sort_by: Literal["scheduled_at", "created_at", "status"] = "scheduled_at",
    order: Literal["asc", "desc"] = "desc",
):
    """The current user's booking history."""
    return booking_service.list_bookings(
        db,
        page=pagination.page,
        size=pagination.size,
        customer_id=user.id,
        status=status_filter,
        sort_by=sort_by,
        order=order,
    )


@router.get("/{booking_id}", response_model=BookingRead)
def get_booking(booking_id: int, db: DbSession, user: CurrentUser):
    return booking_service.get_booking(db, booking_id, user=user)


@router.post("/{booking_id}/cancel", response_model=BookingRead)
def cancel_booking(booking_id: int, db: DbSession, user: CurrentUser):
    """Cancel a PENDING or CONFIRMED booking that hasn't started yet."""
    return booking_service.cancel_booking(db, booking_id, user=user)