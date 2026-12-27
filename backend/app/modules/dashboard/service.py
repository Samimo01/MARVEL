"""Logique métier du module dashboard."""

import time
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.modules.dashboard import repository as repo
from app.modules.dashboard.schemas import (
    CampaignsStats,
    CategoryShare,
    DailyAmount,
    DashboardOut,
    FinancialDonationsStats,
    MonthlyAmount,
    NaturalDonationsStats,
    PendingActions,
    RecentActivityItem,
    YearlyAmount,
)

# ============================================================
# Cache TTL 60s
# ============================================================
_CACHE_TTL_SECONDS = 60
_cache: dict[str, tuple[float, DashboardOut]] = {}


def _get_cached() -> DashboardOut | None:
    entry = _cache.get("dashboard")
    if entry is None:
        return None
    ts, value = entry
    if time.time() - ts > _CACHE_TTL_SECONDS:
        _cache.pop("dashboard", None)
        return None
    return value


def _set_cached(value: DashboardOut) -> None:
    _cache["dashboard"] = (time.time(), value)


def invalidate_cache() -> None:
    _cache.clear()


# ============================================================
# Helpers de complétion
# ============================================================
def _build_daily(
    rows: list[tuple[str, Decimal]],
    today: datetime,
    days: int = 30,
) -> list[DailyAmount]:
    """Complète les 30 derniers jours (ordre croissant)."""
    by_date = {date: amount for date, amount in rows}
    result: list[DailyAmount] = []
    for i in range(days - 1, -1, -1):
        d = (today - timedelta(days=i)).strftime("%Y-%m-%d")
        result.append(DailyAmount(date=d, amount=by_date.get(d, Decimal("0"))))
    return result


def _build_monthly(
    rows: list[tuple[str, Decimal]],
    today: datetime,
    months: int = 6,
) -> list[MonthlyAmount]:
    """Complète les 6 derniers mois (ordre croissant)."""
    by_month = {month: amount for month, amount in rows}
    result: list[MonthlyAmount] = []
    year, month = today.year, today.month
    for i in range(months - 1, -1, -1):
        m = month - i
        y = year
        while m <= 0:
            m += 12
            y -= 1
        key = f"{y:04d}-{m:02d}"
        result.append(MonthlyAmount(month=key, amount=by_month.get(key, Decimal("0"))))
    return result


def _build_yearly(
    rows: list[tuple[str, Decimal]],
    today: datetime,
    years: int = 5,
) -> list[YearlyAmount]:
    """Complète les 5 dernières années (ordre croissant)."""
    by_year = {year: amount for year, amount in rows}
    result: list[YearlyAmount] = []
    for i in range(years - 1, -1, -1):
        y = str(today.year - i)
        result.append(YearlyAmount(year=y, amount=by_year.get(y, Decimal("0"))))
    return result


# ============================================================
# Service principal
# ============================================================
def get_dashboard(db: Session) -> DashboardOut:
    cached = _get_cached()
    if cached is not None:
        return cached

    now = datetime.now(UTC)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)

    # --- Dons financiers ---
    total_amount, count = repo.financial_donations_total(db)

    daily_rows = repo.financial_donations_daily(
        db,
        date_from=today - timedelta(days=29),
    )
    monthly_rows = repo.financial_donations_monthly(
        db,
        date_from=(today - timedelta(days=31 * 5)).replace(day=1),
    )
    yearly_rows = repo.financial_donations_yearly(
        db,
        date_from=today.replace(year=today.year - 4, month=1, day=1),
    )

    financial = FinancialDonationsStats(
        total_amount=total_amount,
        count=count,
        daily=_build_daily(daily_rows, today),
        monthly=_build_monthly(monthly_rows, today),
        yearly=_build_yearly(yearly_rows, today),
    )

    # --- Dons en nature ---
    declared_count = repo.natural_donations_count(db)
    categories_rows = repo.natural_donations_by_category(db)
    total_quantity = sum((q for _, _, q in categories_rows), Decimal("0"))
    by_category: list[CategoryShare] = []
    if total_quantity > 0:
        for id_object, name, quantity in categories_rows:
            if quantity == 0:
                continue
            percentage = float((quantity / total_quantity) * Decimal("100"))
            by_category.append(
                CategoryShare(
                    id_object=id_object,
                    name=name,
                    quantity=quantity,
                    percentage=round(percentage, 1),
                )
            )

    natural = NaturalDonationsStats(
        declared_count=declared_count,
        by_category=by_category,
    )

    # --- Campagnes ---
    campaigns = CampaignsStats(active_count=repo.active_campaigns_count(db))

    # --- Actions en attente ---
    help_count = repo.pending_help_requests_count(db)
    volunteer_count = repo.pending_volunteer_requests_count(db)
    natural_pending = repo.pending_natural_donations_count(db)
    sign_in_pending = repo.pending_sign_ins_count(db)
    pending = PendingActions(
        total=help_count + volunteer_count + natural_pending + sign_in_pending,
        help_requests=help_count,
        volunteer_requests=volunteer_count,
        natural_donations_to_validate=natural_pending,
        sign_ins_to_validate=sign_in_pending,
    )

    # --- Activité récente ---
    activity: list[RecentActivityItem] = []

    recent_dons = repo.recent_natural_dons(db, limit=10)
    don_ids = [d.id_don_n for d in recent_dons]
    names_by_don = repo.natural_don_item_names_for_dons(db, don_ids)
    for don in recent_dons:
        names = names_by_don.get(don.id_don_n, [])
        subtitle = ", ".join(names[:2]) if names else None
        activity.append(
            RecentActivityItem(
                title="Nouveau don en nature déclaré",
                subtitle=subtitle,
                occurred_at=don.created_at,
                status=don.status,
                entity_type="natural_don",
                entity_id=don.id_don_n,
            )
        )

    for campaign in repo.recent_active_campaigns(db, limit=10):
        activity.append(
            RecentActivityItem(
                title="Campagne publiée",
                subtitle=campaign.title,
                occurred_at=campaign.updated_at,
                status="In_progress",
                entity_type="campaign",
                entity_id=campaign.id_campaign,
            )
        )

    for collect in repo.recent_done_collects(db, limit=10):
        activity.append(
            RecentActivityItem(
                title="Collecte confirmée",
                subtitle=collect.place,
                occurred_at=collect.planned_at,
                status="Done",
                entity_type="collect",
                entity_id=collect.id_collect,
            )
        )

    activity.sort(key=lambda x: x.occurred_at, reverse=True)
    recent_activity = activity[:10]

    dashboard = DashboardOut(
        generated_at=now,
        financial_donations=financial,
        natural_donations=natural,
        campaigns=campaigns,
        pending_actions=pending,
        recent_activity=recent_activity,
    )
    _set_cached(dashboard)
    return dashboard
