"""Booking status state machine.

    PENDING ──► CONFIRMED ──► IN_PROGRESS ──► COMPLETED
       │            │
       └──► CANCELLED ◄┘

COMPLETED and CANCELLED are terminal states.
"""
from app.models.enums import BookingStatus

ALLOWED_TRANSITIONS: dict[BookingStatus, frozenset[BookingStatus]] = {
    BookingStatus.PENDING: frozenset({BookingStatus.CONFIRMED, BookingStatus.CANCELLED}),
    BookingStatus.CONFIRMED: frozenset({BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED}),
    BookingStatus.IN_PROGRESS: frozenset({BookingStatus.COMPLETED}),
    BookingStatus.COMPLETED: frozenset(),
    BookingStatus.CANCELLED: frozenset(),
}

# Customers may only cancel, and only before work has started
CUSTOMER_CANCELLABLE: frozenset[BookingStatus] = frozenset({BookingStatus.PENDING, BookingStatus.CONFIRMED})

# Statuses that occupy a time slot (used for double-booking checks)
ACTIVE_STATUSES: frozenset[BookingStatus] = frozenset(
    {BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS}
)


def allowed_next_statuses(current: BookingStatus) -> frozenset[BookingStatus]:
    return ALLOWED_TRANSITIONS[current]


def can_transition(current: BookingStatus, new: BookingStatus) -> bool:
    return new in ALLOWED_TRANSITIONS[current]