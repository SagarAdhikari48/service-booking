from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field, computed_field, field_validator

from app.models.enums import BookingStatus
from app.schemas.common import ORMModel
from app.schemas.service import ServiceSummary
from app.schemas.user import UserSummary
from app.services.booking_rules import allowed_next_statuses


class BookingCreate(BaseModel):
    service_id: int = Field(gt=0)
    scheduled_at: datetime
    contact_phone: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+\-\s()]+$")
    address: str = Field(default="", max_length=255)
    notes: str = Field(default="", max_length=2000)

    @field_validator("scheduled_at")
    @classmethod
    def require_timezone(cls, v: datetime) -> datetime:
        if v.tzinfo is None:
            raise ValueError("scheduled_at must include a timezone, e.g. 2026-12-10T10:00:00+05:45")
        return v


class BookingStatusUpdate(BaseModel):
    status: BookingStatus


class BookingRead(ORMModel):
    id: int
    scheduled_at: datetime
    status: BookingStatus
    contact_phone: str
    address: str
    notes: str
    price_at_booking: Decimal
    cancelled_at: datetime | None
    created_at: datetime
    updated_at: datetime
    service: ServiceSummary
    customer: UserSummary

    @computed_field  # type: ignore[prop-decorator]
    @property
    def allowed_next_statuses(self) -> list[BookingStatus]:
        """Lets the UI render only valid actions; backend remains the source of truth."""
        return sorted(allowed_next_statuses(self.status), key=lambda s: list(BookingStatus).index(s))


class AdminStats(BaseModel):
    total_users: int
    total_services: int
    active_services: int
    total_bookings: int
    bookings_by_status: dict[str, int]