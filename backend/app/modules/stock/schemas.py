"""Schémas Pydantic du module stock."""

from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel


class StockItemOut(BaseModel):
    id_stock: UUID
    id_object: UUID | None
    title: str
    object_type: str | None
    category: str | None
    available_quantity: Decimal
    limit_alert: Decimal | None
