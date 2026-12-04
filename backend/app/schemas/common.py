import math
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict

T = TypeVar("T")


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Page(BaseModel, Generic[T]):
    """Standard paginated response: { items, total, page, size, pages }."""
    items: list[T]
    total: int
    page: int
    size: int
    pages: int

    @classmethod
    def create(cls, items: list, total: int, page: int, size: int) -> "Page[T]":
        return cls(items=items, total=total, page=page, size=size,
                   pages=math.ceil(total / size) if size else 0)


class Message(BaseModel):
    message: str