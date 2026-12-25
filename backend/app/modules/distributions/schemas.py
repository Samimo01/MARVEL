"""Schémas Pydantic du module distributions."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict


class DistributionLineCreate(BaseModel):
    id_stock: UUID
    quantity: Decimal = Field(
        ...,
        gt=0,
        max_digits=15,
        decimal_places=2,
    )


class DistributionCreate(BaseModel):
    id_ben_file: UUID
    distribution_date: datetime | None = None
    lines: list[DistributionLineCreate] = Field(..., min_length=1)


class DistributionUpdate(BaseModel):
    id_ben_file: UUID | None = None
    distribution_date: datetime | None = None
    lines: list[DistributionLineCreate] | None = Field(
        None,
        min_length=1,
    )


class DistributionLineOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_distribution_line: UUID
    id_stock: UUID
    quantity: Decimal


class DistributionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_distribution: UUID
    id_ben_file: UUID
    status: str
    distribution_date: datetime | None
    created_by: UUID | None
    created_at: datetime
    updated_at: datetime
    lines: list[DistributionLineOut]


class DistributionListItem(BaseModel):
    id_distribution: UUID
    id_ben_file: UUID
    status: str
    distribution_date: datetime | None
    created_at: datetime


class DistributionFilters(BaseModel):
    status: str | None = None
    id_ben_file: UUID | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None