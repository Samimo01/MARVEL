"""Schémas Pydantic du module stock."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, model_validator


class StockCreate(BaseModel):
    id_object: UUID
    title: str = Field(..., min_length=1, max_length=100)
    limit_alert: Decimal | None = Field(None, ge=0, max_digits=15, decimal_places=2)


class StockUpdate(BaseModel):
    id_object: UUID | None = None
    title: str | None = Field(None, min_length=1, max_length=100)
    limit_alert: Decimal | None = Field(None, ge=0, max_digits=15, decimal_places=2)


class StockQuantityAdjustment(BaseModel):
    quantity: Decimal | None = Field(
        None,
        ge=0,
        max_digits=15,
        decimal_places=2,
        validation_alias=AliasChoices("quantity", "available_quantity", "new_quantity"),
    )
    reason: str = Field(
        ...,
        min_length=1,
        max_length=500,
        validation_alias=AliasChoices("reason", "motif"),
    )

    @model_validator(mode="before")
    @classmethod
    def normalize_quantity(cls, values):
        if isinstance(values, dict):
            for key in ("available_quantity", "new_quantity"):
                if "quantity" not in values and key in values:
                    values = {**values, "quantity": values[key]}
        return values


class StockItemOut(BaseModel):
    id_stock: UUID
    id_object: UUID | None
    title: str
    object_type: str | None
    category: str | None
    available_quantity: Decimal
    limit_alert: Decimal | None


class StockNaturalDonItemOut(BaseModel):
    """NaturalDonItem rattaché à un stock (STK-07 / STK-08)."""

    model_config = ConfigDict(from_attributes=True)

    id_don_n: UUID
    id_nat: UUID
    description: str | None = None
    declared_quantity: Decimal | None = None
    received_quantity: Decimal | None = None
    id_object: UUID | None = None
    id_stock: UUID | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
