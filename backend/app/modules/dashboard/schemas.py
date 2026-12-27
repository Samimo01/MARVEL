"""Schémas Pydantic du module dashboard."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DailyAmount(BaseModel):
    date: str  # "YYYY-MM-DD"
    amount: Decimal


class MonthlyAmount(BaseModel):
    month: str  # "YYYY-MM"
    amount: Decimal


class YearlyAmount(BaseModel):
    year: str  # "YYYY"
    amount: Decimal


class FinancialDonationsStats(BaseModel):
    total_amount: Decimal
    count: int
    daily: list[DailyAmount]
    monthly: list[MonthlyAmount]
    yearly: list[YearlyAmount]


class CategoryShare(BaseModel):
    id_object: UUID
    name: str
    quantity: Decimal
    percentage: float


class NaturalDonationsStats(BaseModel):
    declared_count: int
    by_category: list[CategoryShare]


class CampaignsStats(BaseModel):
    active_count: int


class PendingActions(BaseModel):
    total: int
    help_requests: int
    volunteer_requests: int
    natural_donations_to_validate: int
    sign_ins_to_validate: int


class RecentActivityItem(BaseModel):
    title: str
    subtitle: str | None
    occurred_at: datetime
    status: str
    entity_type: str  # "natural_don" | "campaign" | "collect"
    entity_id: UUID


class DashboardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    generated_at: datetime
    financial_donations: FinancialDonationsStats
    natural_donations: NaturalDonationsStats
    campaigns: CampaignsStats
    pending_actions: PendingActions
    recent_activity: list[RecentActivityItem]
