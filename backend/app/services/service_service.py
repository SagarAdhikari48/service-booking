from decimal import Decimal
from typing import Literal

from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models import Booking, Service
from app.schemas.common import Page
from app.schemas.service import ServiceCreate, ServiceRead, ServiceUpdate
from app.services import cache

SortField = Literal["name", "price", "created_at", "duration_minutes"]
SORT_COLUMNS = {
    "name": Service.name,
    "price": Service.price,
    "created_at": Service.created_at,
    "duration_minutes": Service.duration_minutes,
}


def list_services(
    db: Session,
    *,
    page: int,
    size: int,
    q: str | None,
    category: str | None,
    min_price: Decimal | None,
    max_price: Decimal | None,
    include_inactive: bool,
    sort_by: SortField,
    order: Literal["asc", "desc"],
) -> Page[ServiceRead]:
    params = dict(page=page, size=size, q=q, category=category, min_price=min_price,
                  max_price=max_price, inactive=include_inactive, sort_by=sort_by, order=order)
    key = cache.make_key(params)
    if (cached := cache.get_json(key)) is not None:
        return Page[ServiceRead].model_validate(cached)

    stmt = select(Service)
    if not include_inactive:
        stmt = stmt.where(Service.is_active.is_(True))
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Service.name.ilike(like), Service.description.ilike(like)))
    if category:
        stmt = stmt.where(func.lower(Service.category) == category.lower())
    if min_price is not None:
        stmt = stmt.where(Service.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Service.price <= max_price)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    direction = asc if order == "asc" else desc
    stmt = stmt.order_by(direction(SORT_COLUMNS[sort_by]), Service.id).offset((page - 1) * size).limit(size)
    items = [ServiceRead.model_validate(s) for s in db.scalars(stmt)]

    result = Page[ServiceRead].create(items, total, page, size)
    cache.set_json(key, result.model_dump(mode="json"))
    return result


def list_categories(db: Session) -> list[str]:
    stmt = select(Service.category).where(Service.is_active.is_(True)).distinct().order_by(Service.category)
    return list(db.scalars(stmt))


def get_service(db: Session, service_id: int, *, include_inactive: bool = False) -> Service:
    service = db.get(Service, service_id)
    if not service or (not service.is_active and not include_inactive):
        raise NotFoundError("Service not found")
    return service


def create_service(db: Session, data: ServiceCreate) -> Service:
    service = Service(**data.model_dump())
    db.add(service)
    db.commit()
    db.refresh(service)
    cache.invalidate_services()
    return service


def update_service(db: Session, service_id: int, data: ServiceUpdate) -> Service:
    service = get_service(db, service_id, include_inactive=True)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(service, field, value)
    db.commit()
    db.refresh(service)
    cache.invalidate_services()
    return service


def delete_service(db: Session, service_id: int) -> Literal["deleted", "deactivated"]:
    """Hard-delete if never booked, otherwise soft-delete to preserve booking history."""
    service = get_service(db, service_id, include_inactive=True)
    has_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.service_id == service_id))
    if has_bookings:
        service.is_active = False
        outcome: Literal["deleted", "deactivated"] = "deactivated"
    else:
        db.delete(service)
        outcome = "deleted"
    db.commit()
    cache.invalidate_services()
    return outcome