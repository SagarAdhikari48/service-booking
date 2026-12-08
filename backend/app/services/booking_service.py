import logging
from datetime import date, datetime, time, timedelta, timezone
from typing import Literal

from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import (
    BadRequestError,
    ConflictError,
    InvalidStatusTransitionError,
    NotFoundError,
)
from app.models import Booking, BookingStatus, Service, User, UserRole
from app.schemas.booking import AdminStats, BookingCreate, BookingRead
from app.schemas.common import Page
from app.services.booking_rules import ACTIVE_STATUSES, CUSTOMER_CANCELLABLE, can_transition
from app.services.utils import ensure_aware, utcnow

logger = logging.getLogger("app.bookings")

# Eager-load relations used in every response -> avoids N+1 queries
_WITH_RELATIONS = (joinedload(Booking.service), joinedload(Booking.customer))


# ---------------------------------------------------------------- create

def create_booking(db: Session, customer: User, data: BookingCreate) -> Booking:
    start = data.scheduled_at.astimezone(timezone.utc)
    if start <= utcnow():
        raise BadRequestError("Booking time must be in the future")

    # Row lock on the service: concurrent requests for the same service are
    # serialized here, so two customers can't both pass the overlap check.
    service = db.scalar(select(Service).where(Service.id == data.service_id).with_for_update())
    if not service or not service.is_active:
        raise NotFoundError("Service not found or unavailable")

    duration = timedelta(minutes=service.duration_minutes)
    end = start + duration
    # Two bookings of the same service overlap when existing.start is in (start - duration, end)
    overlap = db.scalar(
        select(Booking.id).where(
            Booking.service_id == service.id,
            Booking.status.in_(ACTIVE_STATUSES),
            Booking.scheduled_at > start - duration,
            Booking.scheduled_at < end,
        ).limit(1)
    )
    if overlap:
        raise ConflictError("This time slot is already booked. Please choose another time.")

    booking = Booking(
        customer_id=customer.id,
        service_id=service.id,
        scheduled_at=start,
        contact_phone=data.contact_phone.strip(),
        address=data.address.strip(),
        notes=data.notes.strip(),
        price_at_booking=service.price,
        status=BookingStatus.PENDING,
    )
    db.add(booking)
    db.commit()
    logger.info("Booking created id=%s customer=%s service=%s", booking.id, customer.id, service.id)
    return get_booking(db, booking.id, user=customer)


 
def get_booking(db: Session, booking_id: int, *, user: User) -> Booking:
    booking = db.scalar(select(Booking).options(*_WITH_RELATIONS).where(Booking.id == booking_id))
    if not booking:
        raise NotFoundError("Booking not found")
    # Ownership check: customers only see their own bookings.
    # Return 404 (not 403) so we don't reveal that the ID exists.
    if user.role != UserRole.ADMIN and booking.customer_id != user.id:
        raise NotFoundError("Booking not found")
    return booking


# ---------------------------------------------------------------- cancel (customer or admin)

def cancel_booking(db: Session, booking_id: int, *, user: User) -> Booking:
    booking = db.scalar(select(Booking).where(Booking.id == booking_id).with_for_update())
    if not booking or (user.role != UserRole.ADMIN and booking.customer_id != user.id):
        raise NotFoundError("Booking not found")
    if booking.status not in CUSTOMER_CANCELLABLE:
        raise InvalidStatusTransitionError(
            f"A {booking.status.value} booking cannot be cancelled",
            details={"current_status": booking.status.value},
        )
    if user.role != UserRole.ADMIN and ensure_aware(booking.scheduled_at) <= utcnow():
        raise BadRequestError("Past bookings cannot be cancelled")
    booking.status = BookingStatus.CANCELLED
    booking.cancelled_at = utcnow()
    db.commit()
    logger.info("Booking cancelled id=%s by user=%s", booking.id, user.id)
    return get_booking(db, booking.id, user=user)


# ---------------------------------------------------------------- status change (admin, Step 12)

def update_status(db: Session, booking_id: int, new_status: BookingStatus, *, admin: User) -> Booking:
    booking = db.scalar(select(Booking).where(Booking.id == booking_id).with_for_update())
    if not booking:
        raise NotFoundError("Booking not found")
    if booking.status == new_status:
        raise InvalidStatusTransitionError(f"Booking is already {new_status.value}")
    if not can_transition(booking.status, new_status):
        raise InvalidStatusTransitionError(
            f"Cannot change status from {booking.status.value} to {new_status.value}",
            details={"current_status": booking.status.value, "requested_status": new_status.value},
        )
    old = booking.status
    booking.status = new_status
    if new_status == BookingStatus.CANCELLED:
        booking.cancelled_at = utcnow()
    db.commit()
    logger.info("Booking id=%s status %s -> %s by admin=%s", booking.id, old.value, new_status.value, admin.id)
    return get_booking(db, booking.id, user=admin)


# ---------------------------------------------------------------- list (customer history + admin)

def list_bookings(
    db: Session,
    *,
    page: int,
    size: int,
    customer_id: int | None = None,
    status: BookingStatus | None = None,
    service_id: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    sort_by: Literal["scheduled_at", "created_at", "status"] = "scheduled_at",
    order: Literal["asc", "desc"] = "desc",
) -> Page[BookingRead]:
    stmt = select(Booking)
    if customer_id is not None:
        stmt = stmt.where(Booking.customer_id == customer_id)
    if status is not None:
        stmt = stmt.where(Booking.status == status)
    if service_id is not None:
        stmt = stmt.where(Booking.service_id == service_id)
    if date_from:
        stmt = stmt.where(Booking.scheduled_at >= datetime.combine(date_from, time.min, tzinfo=timezone.utc))
    if date_to:
        stmt = stmt.where(Booking.scheduled_at < datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=timezone.utc))
    if date_from and date_to and date_from > date_to:
        raise BadRequestError("date_from must be before date_to")

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    sort_col = {"scheduled_at": Booking.scheduled_at, "created_at": Booking.created_at, "status": Booking.status}[sort_by]
    direction = asc if order == "asc" else desc
    stmt = (
        stmt.options(*_WITH_RELATIONS)
        .order_by(direction(sort_col), Booking.id.desc())
        .offset((page - 1) * size)
        .limit(size)
    )
    items = [BookingRead.model_validate(b) for b in db.scalars(stmt).unique()]
    return Page[BookingRead].create(items, total, page, size)


# ---------------------------------------------------------------- dashboard numbers (admin, Step 12)

def admin_stats(db: Session) -> AdminStats:
    by_status = dict(db.execute(select(Booking.status, func.count()).group_by(Booking.status)).all())
    return AdminStats(
        total_users=db.scalar(select(func.count(User.id))) or 0,
        total_services=db.scalar(select(func.count(Service.id))) or 0,
        active_services=db.scalar(select(func.count(Service.id)).where(Service.is_active.is_(True))) or 0,
        total_bookings=sum(by_status.values()),
        bookings_by_status={s.value: by_status.get(s, 0) for s in BookingStatus},
    )