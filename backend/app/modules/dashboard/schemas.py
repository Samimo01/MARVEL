"""Schémas Pydantic du module dashboard."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

# ============================================================
# ADM-01 (existant)
# ============================================================


class DailyAmount(BaseModel):
    date: str
    amount: Decimal


class MonthlyAmount(BaseModel):
    month: str
    amount: Decimal


class YearlyAmount(BaseModel):
    year: str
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
    entity_type: str
    entity_id: UUID


class DashboardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    generated_at: datetime
    financial_donations: FinancialDonationsStats
    natural_donations: NaturalDonationsStats
    campaigns: CampaignsStats
    pending_actions: PendingActions
    recent_activity: list[RecentActivityItem]


# ============================================================
# Bloc commun : notifications
# ============================================================


class NotificationItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_notif: UUID
    title: str | None
    message: str
    created_at: datetime
    entity_type: str | None
    entity_id: UUID | None
    is_read: bool


class NotificationsBlock(BaseModel):
    unread_count: int
    latest: list[NotificationItem]


# ============================================================
# DSH-01 : Stock_Manager
# ============================================================


class StockCriticalItem(BaseModel):
    id_stock: UUID
    title: str
    available_quantity: Decimal
    limit_alert: Decimal | None


class StockBlock(BaseModel):
    total_items: int
    out_of_stock_count: int
    below_limit_count: int
    critical: list[StockCriticalItem]


class NaturalDonationsByStatus(BaseModel):
    Declare: int = 0
    valid: int = 0
    Collection_Planned: int = 0
    Refuse: int = 0
    In_Stock: int = 0


class StockManagerNaturalDonations(BaseModel):
    by_status: NaturalDonationsByStatus
    to_validate: int
    to_plan_collect: int
    to_receive: int


class StockItemsBlock(BaseModel):
    received_not_stocked: int
    non_compliant_count: int
    stocked_quantity: Decimal


class UpcomingCollect(BaseModel):
    id_collect: UUID
    place: str
    planned_at: datetime


class CollectsBlock(BaseModel):
    upcoming: list[UpcomingCollect]
    late_count: int


class DistributionByStatus(BaseModel):
    Planned: int = 0
    Exited: int = 0
    Delivered_confirmed: int = 0
    Canceled: int = 0


class NextDistribution(BaseModel):
    id_distrib: UUID
    planned_at: datetime | None
    lines_count: int


class StockManagerDistributions(BaseModel):
    by_status: DistributionByStatus
    next_7_days: list[NextDistribution]
    exited_not_confirmed_count: int
    distributed_quantity: Decimal


class StockManagerDashboardOut(BaseModel):
    generated_at: datetime
    notifications: NotificationsBlock
    stock: StockBlock
    natural_donations: StockManagerNaturalDonations
    items: StockItemsBlock
    collects: CollectsBlock
    distributions: StockManagerDistributions


# ============================================================
# DSH-02 : Collection_Manager
# ============================================================


class RequestStatusCounts(BaseModel):
    Submissive: int = 0
    In_progress: int = 0
    Incomplete: int = 0
    Accept: int = 0
    Refuse: int = 0


class HelpRequestTypeCount(BaseModel):
    help_request_type: str | None
    count: int


class HelpRequestsBlock(BaseModel):
    by_status: RequestStatusCounts
    by_type: list[HelpRequestTypeCount]


class VolunteerRequestsBlock(BaseModel):
    by_status: RequestStatusCounts


class RequestsBlock(BaseModel):
    help: HelpRequestsBlock
    volunteer: VolunteerRequestsBlock
    to_process_total: int
    oldest_pending_at: datetime | None
    avg_processing_days: float | None
    acceptance_rate: float | None


class BeneficiaryFilesBlock(BaseModel):
    by_status: dict[str, int]
    new_count: int


class CampaignStatusCounts(BaseModel):
    Draft: int = 0
    In_progress: int = 0
    closed: int = 0
    Invisible: int = 0


class CampaignActiveItem(BaseModel):
    id_campaign: UUID
    title: str
    goal: Decimal | None
    balance: Decimal
    progress_rate: float | None
    days_left: int | None


class CollectionCampaignsBlock(BaseModel):
    by_status: CampaignStatusCounts
    ending_soon_count: int
    active: list[CampaignActiveItem]


class EventItem(BaseModel):
    id_event: UUID
    title: str
    event_at: datetime | None
    place: str | None
    campaign_title: str | None


class EventsBlock(BaseModel):
    upcoming: list[EventItem]


class MissionStatusCounts(BaseModel):
    Draft: int = 0
    Publish: int = 0
    Complete: int = 0
    Finished: int = 0
    Canceled: int = 0


class MissionNextItem(BaseModel):
    id_mission: UUID
    title: str
    start_at: datetime | None
    seat_number: int | None
    validated_sign_ins: int


class MissionsBlock(BaseModel):
    by_status: MissionStatusCounts
    next: list[MissionNextItem]
    fill_rate: float | None
    understaffed_48h_count: int


class CollectionManagerDashboardOut(BaseModel):
    generated_at: datetime
    notifications: NotificationsBlock
    requests: RequestsBlock
    beneficiary_files: BeneficiaryFilesBlock
    campaigns: CollectionCampaignsBlock
    events: EventsBlock
    missions: MissionsBlock
    sign_ins: dict[str, int]
    volunteers: dict[str, int]
    collects: dict[str, int]


# ============================================================
# DSH-03 : Treasurer
# ============================================================


class PeriodOut(BaseModel):
    from_: datetime = Field(..., alias="from")
    to: datetime

    model_config = ConfigDict(populate_by_name=True)


class TreasurerDonationsBlock(BaseModel):
    total_amount: Decimal
    count: int
    previous_period_amount: Decimal
    variation_percent: float | None
    average: Decimal | None
    max: Decimal | None
    anonymous_share: float | None
    pending: dict[str, Decimal | int]
    failure: dict[str, float | int | None]
    failure_reasons: list[dict[str, str | int]]
    monthly: list[dict[str, str | Decimal | int]]


class TreasurerFundLatestItem(BaseModel):
    id_fund: UUID
    amount: Decimal
    category: str | None
    transaction_at: datetime
    event_title: str | None


class TreasurerExpensesBlock(BaseModel):
    total: Decimal
    period_total: Decimal
    by_category: list[dict[str, str | Decimal]]
    monthly: list[dict[str, str | Decimal]]
    without_proof_count: int
    latest: list[TreasurerFundLatestItem]


class TreasurerCampaignBalance(BaseModel):
    id_campaign: UUID
    title: str
    status: str
    goal: Decimal | None
    balance: Decimal
    progress_rate: float | None
    donors_count: int
    anonymous_count: int
    pending_amount: Decimal


class TreasurerEventExpenseItem(BaseModel):
    id_event: UUID
    title: str
    campaign_title: str | None
    amount: Decimal


class TreasurerEventsBlock(BaseModel):
    expenses: list[TreasurerEventExpenseItem]


class TreasurerDashboardOut(BaseModel):
    generated_at: datetime
    period: PeriodOut
    notifications: NotificationsBlock
    donations: TreasurerDonationsBlock
    expenses: TreasurerExpensesBlock
    balance: dict[str, Decimal]
    campaigns: dict[str, list[TreasurerCampaignBalance]]
    events: TreasurerEventsBlock


# ============================================================
# DSH-04 : Beneficiary
# ============================================================


class BeneficiaryHelpLatest(BaseModel):
    id_help_req: UUID
    help_request_type: str | None
    status: str
    request_at: datetime
    reply_at: datetime | None
    reason: str | None


class BeneficiaryActionRequired(BaseModel):
    id_help_req: UUID
    reason: str | None
    request_at: datetime


class BeneficiaryHelpBlock(BaseModel):
    total: int
    by_status: RequestStatusCounts
    latest: BeneficiaryHelpLatest | None
    action_required: list[BeneficiaryActionRequired]


class BeneficiaryFileBlock(BaseModel):
    exists: bool
    id_ben_file: UUID | None
    status: str | None
    created_at: datetime | None


class DistributionItemTitleQty(BaseModel):
    title: str
    quantity: Decimal


class NextDistributionItem(BaseModel):
    id_distrib: UUID
    planned_at: datetime | None
    items: list[DistributionItemTitleQty]


class DistributionHistoryItem(BaseModel):
    id_distrib: UUID
    planned_at: datetime | None
    status: str
    items_count: int


class BeneficiaryDistributionsBlock(BaseModel):
    by_status: DistributionByStatus
    next: NextDistributionItem | None
    to_confirm: list[NextDistributionItem]
    history: list[DistributionHistoryItem]


class BeneficiaryDashboardOut(BaseModel):
    generated_at: datetime
    notifications: NotificationsBlock
    help_requests: BeneficiaryHelpBlock
    beneficiary_file: BeneficiaryFileBlock
    distributions: BeneficiaryDistributionsBlock


# ============================================================
# DSH-05 : Volunteer
# ============================================================


class VolunteerMissionEvent(BaseModel):
    id_event: UUID
    title: str


class VolunteerUpcomingMission(BaseModel):
    id_mission: UUID
    title: str
    start_at: datetime | None
    finish_at: datetime | None
    status: str
    event: VolunteerMissionEvent | None


class VolunteerMyMissionsBlock(BaseModel):
    upcoming: list[VolunteerUpcomingMission]
    pending_sign_ins_count: int
    canceled_sign_ins_count: int
    completed_count: int
    estimated_hours: Decimal = Field(
        ...,
        description=(
            "Estimation des heures effectuées sur les missions terminées "
            "de la période (sum(finish_at - start_at)). Ce n'est pas un "
            "pointage réel : il n'existe pas de table de présence."
        ),
    )


class AvailableMissionItem(BaseModel):
    id_mission: UUID
    title: str
    start_at: datetime | None
    seat_number: int | None
    seats_left: int | None
    required_skills: list[str]


class AvailableMissionsBlock(BaseModel):
    count: int
    next: list[AvailableMissionItem]


class VolunteerEventItem(BaseModel):
    id_event: UUID
    title: str
    event_at: datetime | None
    place: str | None


class VolunteerCanceledMission(BaseModel):
    id_mission: UUID
    title: str
    start_at: datetime | None


class VolunteerDashboardOut(BaseModel):
    generated_at: datetime
    notifications: NotificationsBlock
    my_missions: VolunteerMyMissionsBlock
    available_missions: AvailableMissionsBlock
    upcoming_events: list[VolunteerEventItem]
    recently_canceled_missions: list[VolunteerCanceledMission]


# ============================================================
# DSH-00 : Orientation
# ============================================================


class AvailableDashboards(BaseModel):
    available: list[str]
