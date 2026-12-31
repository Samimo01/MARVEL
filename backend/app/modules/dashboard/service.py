"""Logique métier du module dashboard."""

import time
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.modules.dashboard import repository as repo
from app.modules.dashboard.schemas import (
    AvailableDashboards,
    AvailableMissionItem,
    AvailableMissionsBlock,
    BeneficiaryActionRequired,
    BeneficiaryDashboardOut,
    BeneficiaryDistributionsBlock,
    BeneficiaryFileBlock,
    BeneficiaryFilesBlock,
    BeneficiaryHelpBlock,
    BeneficiaryHelpLatest,
    CampaignActiveItem,
    CampaignsStats,
    CategoryShare,
    CollectionCampaignsBlock,
    CollectionManagerDashboardOut,
    CollectsBlock,
    DailyAmount,
    DashboardOut,
    DistributionHistoryItem,
    DistributionItemTitleQty,
    EventItem,
    EventsBlock,
    FinancialDonationsStats,
    HelpRequestsBlock,
    HelpRequestTypeCount,
    MissionNextItem,
    MissionsBlock,
    MonthlyAmount,
    NaturalDonationsStats,
    NextDistribution,
    NextDistributionItem,
    NotificationItem,
    NotificationsBlock,
    PendingActions,
    RecentActivityItem,
    RequestsBlock,
    StockBlock,
    StockCriticalItem,
    StockItemsBlock,
    StockManagerDashboardOut,
    StockManagerDistributions,
    StockManagerNaturalDonations,
    TreasurerCampaignBalance,
    TreasurerDashboardOut,
    TreasurerDonationsBlock,
    TreasurerEventExpenseItem,
    TreasurerEventsBlock,
    TreasurerExpensesBlock,
    TreasurerFundLatestItem,
    UpcomingCollect,
    VolunteerCanceledMission,
    VolunteerDashboardOut,
    VolunteerEventItem,
    VolunteerMissionEvent,
    VolunteerMyMissionsBlock,
    VolunteerRequestsBlock,
    VolunteerUpcomingMission,
    YearlyAmount,
)

# ============================================================
# Cache TTL 60s (ADM-01 uniquement)
# ============================================================
_CACHE_TTL_SECONDS = 60
_cache: dict[str, tuple[float, DashboardOut]] = {}


def _as_aware(value: datetime | None) -> datetime | None:
    """Retourne un datetime aware (UTC) ; convertit un naïf en UTC."""
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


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
# Helpers de complétion (ADM-01)
# ============================================================
def _build_daily(
    rows: list[tuple[str, Decimal]],
    today: datetime,
    days: int = 30,
) -> list[DailyAmount]:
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
    by_year = {year: amount for year, amount in rows}
    result: list[YearlyAmount] = []
    for i in range(years - 1, -1, -1):
        y = str(today.year - i)
        result.append(YearlyAmount(year=y, amount=by_year.get(y, Decimal("0"))))
    return result


def _build_months_12(rows: list, today: datetime) -> list[dict]:
    """Complète 12 mois. Accepte (month, amount) ou (month, amount, count)."""
    by_month: dict[str, tuple[Decimal, int]] = {}
    for row in rows:
        if len(row) == 2:
            m, a = row
            by_month[m] = (Decimal(a), 0)
        else:
            m, a, c = row
            by_month[m] = (Decimal(a), int(c))
    result = []
    y, m = today.year, today.month
    for i in range(11, -1, -1):
        mm = m - i
        yy = y
        while mm <= 0:
            mm += 12
            yy -= 1
        key = f"{yy:04d}-{mm:02d}"
        a, c = by_month.get(key, (Decimal("0"), 0))
        result.append({"month": key, "amount": a, "count": c})
    return result


# ============================================================
# ADM-01 : Admin dashboard
# ============================================================
def get_dashboard(db: Session) -> DashboardOut:
    cached = _get_cached()
    if cached is not None:
        return cached

    now = datetime.now(UTC)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)

    total_amount, count = repo.financial_donations_total(db)
    daily_rows = repo.financial_donations_daily(db, date_from=today - timedelta(days=29))
    monthly_rows = repo.financial_donations_monthly(
        db, date_from=(today - timedelta(days=31 * 5)).replace(day=1)
    )
    yearly_rows = repo.financial_donations_yearly(
        db, date_from=today.replace(year=today.year - 4, month=1, day=1)
    )

    financial = FinancialDonationsStats(
        total_amount=total_amount,
        count=count,
        daily=_build_daily(daily_rows, today),
        monthly=_build_monthly(monthly_rows, today),
        yearly=_build_yearly(yearly_rows, today),
    )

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
    natural = NaturalDonationsStats(declared_count=declared_count, by_category=by_category)

    campaigns = CampaignsStats(active_count=repo.active_campaigns_count(db))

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


# ============================================================
# Helpers communs aux dashboards par rôle
# ============================================================
def _notification_block(db: Session, user_id) -> NotificationsBlock:
    unread, latest = repo.notification_block(db, user_id)
    return NotificationsBlock(
        unread_count=unread,
        latest=[NotificationItem.model_validate(n) for n in latest],
    )


def _compute_period(from_: datetime | None, to: datetime | None) -> tuple[datetime, datetime]:
    from fastapi import HTTPException, status

    now = datetime.now(UTC)
    to_ = to or now
    from_ = from_ or (to_ - timedelta(days=30))
    if from_ > to_:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "La date 'from' doit précéder 'to'.",
        )
    return from_, to_


# ============================================================
# DSH-00 : Orientation
# ============================================================
_DASHBOARD_ROLE_MAP = {
    "Beneficiary": "beneficiary",
    "Volunteer": "volunteer",
    "Stock_Manager": "stock_manager",
    "Collection_Manager": "collection_manager",
    "Treasurer": "treasurer",
    "Administrator": "admin",
}


def get_available_dashboards(db: Session, user) -> AvailableDashboards:
    roles = repo.user_role_names(db, user.id_user)
    available = set()
    for r in roles:
        mapped = _DASHBOARD_ROLE_MAP.get(r)
        if mapped:
            available.add(mapped)
    if "Administrator" in roles:
        available = set(_DASHBOARD_ROLE_MAP.values())
    return AvailableDashboards(available=sorted(available))


# ============================================================
# DSH-01 : Stock_Manager
# ============================================================
def get_stock_manager_dashboard(
    db: Session,
    user,
    *,
    from_: datetime | None,
    to: datetime | None,
) -> StockManagerDashboardOut:
    from_, to = _compute_period(from_, to)
    now = datetime.now(UTC)

    total, out_of_stock, below_limit, critical = repo.stock_stats(db)
    stock_block = StockBlock(
        total_items=total,
        out_of_stock_count=out_of_stock,
        below_limit_count=below_limit,
        critical=[
            StockCriticalItem(
                id_stock=s.id_stock,
                title=s.title,
                available_quantity=s.available_quantity,
                limit_alert=s.limit_alert,
            )
            for s, _ in critical
        ],
    )

    by_status = repo.natural_donations_by_status(db)
    nat_block = StockManagerNaturalDonations(
        by_status={
            k: int(by_status.get(k, 0))
            for k in ("Declare", "valid", "Collection_Planned", "Refuse", "In_Stock")
        },
        to_validate=int(by_status.get("Declare", 0)),
        to_plan_collect=repo.natural_donations_to_plan_collect(db),
        to_receive=repo.natural_donations_to_receive(db),
    )

    items_block = StockItemsBlock(
        received_not_stocked=repo.items_received_not_stocked(db),
        non_compliant_count=repo.items_non_compliant(db, from_, to),
        stocked_quantity=repo.items_stocked_quantity(db, from_, to),
    )

    collects_block = CollectsBlock(
        upcoming=[
            UpcomingCollect(id_collect=c.id_collect, place=c.place, planned_at=c.planned_at)
            for c in repo.collects_upcoming(db)
        ],
        late_count=repo.collects_late_count(db),
    )

    dist_by_status = repo.distributions_by_status(db)
    next_dist = [
        NextDistribution(
            id_distrib=d.id_distribution,
            planned_at=d.created_at,
            lines_count=lc,
        )
        for d, lc in repo.distributions_next_7_days(db)
    ]
    dist_block = StockManagerDistributions(
        by_status={
            k: int(dist_by_status.get(k, 0))
            for k in ("Planned", "Exited", "Delivered_confirmed", "Canceled")
        },
        next_7_days=next_dist,
        exited_not_confirmed_count=repo.distributions_exited_not_confirmed_count(db),
        distributed_quantity=repo.distributions_distributed_quantity(db, from_, to),
    )

    return StockManagerDashboardOut(
        generated_at=now,
        notifications=_notification_block(db, user.id_user),
        stock=stock_block,
        natural_donations=nat_block,
        items=items_block,
        collects=collects_block,
        distributions=dist_block,
    )


# ============================================================
# DSH-02 : Collection_Manager
# ============================================================
def get_collection_manager_dashboard(
    db: Session,
    user,
    *,
    from_: datetime | None,
    to: datetime | None,
) -> CollectionManagerDashboardOut:
    from_, to = _compute_period(from_, to)
    now = datetime.now(UTC)

    h_status = repo.help_requests_by_status(db)
    v_status = repo.volunteer_requests_by_status(db)
    req_block = RequestsBlock(
        help=HelpRequestsBlock(
            by_status={
                k: int(h_status.get(k, 0))
                for k in ("Submissive", "In_progress", "Incomplete", "Accept", "Refuse")
            },
            by_type=[
                HelpRequestTypeCount(help_request_type=t, count=c)
                for t, c in repo.help_requests_by_type(db)
            ],
        ),
        volunteer=VolunteerRequestsBlock(
            by_status={
                k: int(v_status.get(k, 0))
                for k in ("Submissive", "In_progress", "Incomplete", "Accept", "Refuse")
            },
        ),
        to_process_total=repo.requests_to_process_total(db),
        oldest_pending_at=repo.requests_oldest_pending_at(db),
        avg_processing_days=repo.requests_avg_processing_days(db, from_, to),
        acceptance_rate=repo.requests_acceptance_rate(db, from_, to),
    )

    bf_status = repo.beneficiary_files_by_status(db)
    bf_block = BeneficiaryFilesBlock(
        by_status={k: int(bf_status.get(k, 0)) for k in ("activated", "Suspended", "Closed")},
        new_count=repo.beneficiary_files_new_count(db, from_, to),
    )

    c_status = repo.campaigns_by_status(db)
    active_campaigns = repo.campaigns_active(db)
    balances = repo.campaign_balances(db, [c.id_campaign for c in active_campaigns])
    active_items: list[CampaignActiveItem] = []
    for c in active_campaigns:
        bal = balances.get(c.id_campaign, Decimal("0"))
        progress = (
            float(bal / c.goal * Decimal("100")) if c.goal is not None and c.goal > 0 else None
        )
        days_left = (c.finish_at.date() - now.date()).days if c.finish_at is not None else None
        active_items.append(
            CampaignActiveItem(
                id_campaign=c.id_campaign,
                title=c.title,
                goal=c.goal,
                balance=bal,
                progress_rate=round(progress, 2) if progress is not None else None,
                days_left=days_left,
            )
        )
    campaigns_block = CollectionCampaignsBlock(
        by_status={
            k: int(c_status.get(k, 0)) for k in ("Draft", "In_progress", "closed", "Invisible")
        },
        ending_soon_count=repo.campaigns_ending_soon_count(db),
        active=active_items,
    )

    events_block = EventsBlock(
        upcoming=[
            EventItem(
                id_event=e.id_event,
                title=e.title,
                event_at=e.event_at,
                place=e.place,
                campaign_title=ctitle,
            )
            for e, ctitle in repo.events_upcoming(db)
        ]
    )

    m_status = repo.missions_by_status(db)
    missions_block = MissionsBlock(
        by_status={
            k: int(m_status.get(k, 0))
            for k in ("Draft", "Publish", "Complete", "Finished", "Canceled")
        },
        next=[
            MissionNextItem(
                id_mission=m.id_mission,
                title=m.title,
                start_at=m.start_at,
                seat_number=m.seat_number,
                validated_sign_ins=vsi,
            )
            for m, vsi in repo.missions_next(db)
        ],
        fill_rate=repo.missions_fill_rate(db),
        understaffed_48h_count=repo.missions_understaffed_48h_count(db),
    )

    return CollectionManagerDashboardOut(
        generated_at=now,
        notifications=_notification_block(db, user.id_user),
        requests=req_block,
        beneficiary_files=bf_block,
        campaigns=campaigns_block,
        events=events_block,
        missions=missions_block,
        sign_ins={"to_validate_count": repo.sign_ins_to_validate_count(db)},
        volunteers={"active_count": repo.volunteers_active_count(db)},
        collects={"upcoming_count": repo.collects_upcoming_count(db)},
    )


# ============================================================
# DSH-03 : Treasurer
# ============================================================
def get_treasurer_dashboard(
    db: Session,
    user,
    *,
    from_: datetime | None,
    to: datetime | None,
) -> TreasurerDashboardOut:
    from_, to = _compute_period(from_, to)
    now = datetime.now(UTC)
    duration = to - from_
    prev_from = from_ - duration
    prev_to = from_

    total, count, anonymous, avg, max_ = repo.donations_success_between(db, from_, to)
    prev_total = repo.donations_success_between(db, prev_from, prev_to)[0]
    variation = round(float((total - prev_total) / prev_total * 100), 2) if prev_total else None
    anonymous_share = round(anonymous / count * 100, 2) if count else None

    pending_count, pending_amount = repo.donations_pending(db)
    failure_count, failure_reasons = repo.donations_failure_between(db, from_, to)
    failure_total = count + failure_count
    failure_rate = round(failure_count / failure_total * 100, 2) if failure_total else None

    monthly_donations = repo.donations_monthly(db, (now - timedelta(days=31 * 11)).replace(day=1))
    monthly_block = _build_months_12(monthly_donations, now)

    donations_block = TreasurerDonationsBlock(
        total_amount=total,
        count=count,
        previous_period_amount=prev_total,
        variation_percent=variation,
        average=avg,
        max=max_,
        anonymous_share=anonymous_share,
        pending={"count": pending_count, "amount": pending_amount},
        failure={"count": failure_count, "rate": failure_rate},
        failure_reasons=[{"reason": r, "count": c} for r, c in failure_reasons],
        monthly=monthly_block,
    )

    # --- Dépenses (funds) ---
    global_funds = repo.funds_total(db)
    period_funds = repo.funds_period_total(db, from_, to)
    by_cat = repo.funds_by_category(db, from_, to)
    monthly_funds = repo.funds_monthly(db, (now - timedelta(days=31 * 11)).replace(day=1))
    monthly_funds_block = [
        {"month": x["month"], "amount": x["amount"]} for x in _build_months_12(monthly_funds, now)
    ]
    latest_funds = [
        TreasurerFundLatestItem(
            id_fund=f.id_fund,
            amount=f.amount,
            category=f.category,
            transaction_at=f.transaction_at,
            event_title=etitle,
        )
        for f, etitle in repo.funds_latest(db)
    ]

    expenses_block = TreasurerExpensesBlock(
        total=global_funds,
        period_total=period_funds,
        by_category=[{"category": c, "amount": a} for c, a in by_cat],
        monthly=monthly_funds_block,
        without_proof_count=repo.funds_without_proof_count(db),
        latest=latest_funds,
    )

    # --- Balance globale : dons Success (toutes périodes) - funds (toutes périodes) ---
    all_donations, _ = repo.financial_donations_total(db)
    balance_block = {"global": all_donations - global_funds}

    # --- Campagnes ---
    campaign_stats = repo.campaign_donor_stats(db)
    campaigns_balances = []
    for s in campaign_stats:
        progress = (
            float(s["balance"] / s["goal"] * Decimal("100"))
            if s["goal"] is not None and s["goal"] > 0
            else None
        )
        campaigns_balances.append(
            TreasurerCampaignBalance(
                id_campaign=s["id_campaign"],
                title=s["title"],
                status=s["status"],
                goal=s["goal"],
                balance=s["balance"],
                progress_rate=round(progress, 2) if progress is not None else None,
                donors_count=s["donors_count"],
                anonymous_count=s["anonymous_count"],
                pending_amount=s["pending_amount"],
            )
        )

    events_expenses = [
        TreasurerEventExpenseItem(
            id_event=e.id_event,
            title=e.title,
            campaign_title=ctitle,
            amount=amt,
        )
        for e, ctitle, amt in repo.event_expenses(db)
    ]

    return TreasurerDashboardOut(
        generated_at=now,
        period={"from": from_, "to": to},
        notifications=_notification_block(db, user.id_user),
        donations=donations_block,
        expenses=expenses_block,
        balance=balance_block,
        campaigns={"balances": campaigns_balances},
        events=TreasurerEventsBlock(expenses=events_expenses),
    )


# ============================================================
# DSH-04 : Beneficiary (user_id uniquement)
# ============================================================
def get_beneficiary_dashboard(
    db: Session,
    user,
) -> BeneficiaryDashboardOut:
    now = datetime.now(UTC)
    uid = user.id_user

    hr_list = repo.beneficiary_help_requests(db, uid)
    by_status = {k: 0 for k in ("Submissive", "In_progress", "Incomplete", "Accept", "Refuse")}
    for hr in hr_list:
        if hr.status in by_status:
            by_status[hr.status] += 1
    latest = (
        BeneficiaryHelpLatest(
            id_help_req=hr_list[0].id_help_req,
            help_request_type=hr_list[0].help_request_type,
            status=hr_list[0].status,
            request_at=hr_list[0].request_at,
            reply_at=hr_list[0].reply_at,
            reason=hr_list[0].reason,
        )
        if hr_list
        else None
    )
    action_required = [
        BeneficiaryActionRequired(
            id_help_req=hr.id_help_req,
            reason=hr.reason,
            request_at=hr.request_at,
        )
        for hr in hr_list
        if hr.status == "Incomplete"
    ]
    help_block = BeneficiaryHelpBlock(
        total=len(hr_list),
        by_status=by_status,
        latest=latest,
        action_required=action_required,
    )

    bf = repo.beneficiary_file_for_user(db, uid)
    file_block = (
        BeneficiaryFileBlock(
            exists=True,
            id_ben_file=bf.id_ben_file,
            status=bf.status,
            created_at=bf.created_at,
        )
        if bf
        else BeneficiaryFileBlock(exists=False, id_ben_file=None, status=None, created_at=None)
    )

    if not bf:
        dist_block = BeneficiaryDistributionsBlock(
            by_status={k: 0 for k in ("Planned", "Exited", "Delivered_confirmed", "Canceled")},
            next=None,
            to_confirm=[],
            history=[],
        )
    else:
        dists = repo.beneficiary_distributions(db, bf.id_ben_file)
        d_by_status = {k: 0 for k in ("Planned", "Exited", "Delivered_confirmed", "Canceled")}
        for d in dists:
            if d.status in d_by_status:
                d_by_status[d.status] += 1

        planned_future = [
            d
            for d in dists
            if d.status == "Planned" and d.created_at is not None and _as_aware(d.created_at) >= now
        ]
        next_dist = planned_future[0] if planned_future else None

        exited = [d for d in dists if d.status == "Exited"]

        line_titles = repo.distribution_lines_with_titles(db, [d.id_distribution for d in dists])
        lines_count = repo.distribution_lines_count_map(db, [d.id_distribution for d in dists])

        def _items_for(d):
            return [
                DistributionItemTitleQty(title=t, quantity=q)
                for t, q in line_titles.get(d.id_distribution, [])
            ]

        history = [
            DistributionHistoryItem(
                id_distrib=d.id_distribution,
                planned_at=d.created_at,
                status=d.status,
                items_count=lines_count.get(d.id_distribution, 0),
            )
            for d in dists[:5]
        ]
        dist_block = BeneficiaryDistributionsBlock(
            by_status=d_by_status,
            next=(
                NextDistributionItem(
                    id_distrib=next_dist.id_distribution,
                    planned_at=next_dist.created_at,
                    items=_items_for(next_dist),
                )
                if next_dist
                else None
            ),
            to_confirm=[
                NextDistributionItem(
                    id_distrib=d.id_distribution,
                    planned_at=d.created_at,
                    items=_items_for(d),
                )
                for d in exited
            ],
            history=history,
        )
        dists = repo.beneficiary_distributions(db, bf.id_ben_file)
        d_by_status = {k: 0 for k in ("Planned", "Exited", "Delivered_confirmed", "Canceled")}
        for d in dists:
            if d.status in d_by_status:
                d_by_status[d.status] += 1

            planned_future = [
                d
                for d in dists
                if d.status == "Planned"
                and d.created_at is not None
                and _as_aware(d.created_at) >= now
            ]
        next_dist = planned_future[0] if planned_future else None
        exited = [d for d in dists if d.status == "Exited"]

        line_titles = repo.distribution_lines_with_titles(db, [d.id_distribution for d in dists])
        lines_count = repo.distribution_lines_count_map(db, [d.id_distribution for d in dists])

        def _items_for(d):
            return [
                DistributionItemTitleQty(title=t, quantity=q)
                for t, q in line_titles.get(d.id_distribution, [])
            ]

        history = [
            DistributionHistoryItem(
                id_distrib=d.id_distribution,
                planned_at=d.created_at,
                status=d.status,
                items_count=lines_count.get(d.id_distribution, 0),
            )
            for d in dists[:5]
        ]
        dist_block = BeneficiaryDistributionsBlock(
            by_status=d_by_status,
            next=(
                NextDistributionItem(
                    id_distrib=next_dist.id_distribution,
                    planned_at=next_dist.created_at,
                    items=_items_for(next_dist),
                )
                if next_dist
                else None
            ),
            to_confirm=[
                NextDistributionItem(
                    id_distrib=d.id_distribution,
                    planned_at=d.planned_at,
                    items=_items_for(d),
                )
                for d in exited
            ],
            history=history,
        )

    return BeneficiaryDashboardOut(
        generated_at=now,
        notifications=_notification_block(db, uid),
        help_requests=help_block,
        beneficiary_file=file_block,
        distributions=dist_block,
    )


# ============================================================
# DSH-05 : Volunteer
# ============================================================
def get_volunteer_dashboard(
    db: Session,
    user,
    *,
    from_: datetime | None,
    to: datetime | None,
) -> VolunteerDashboardOut:
    from_, to = _compute_period(from_, to)
    now = datetime.now(UTC)
    uid = user.id_user

    upcoming_rows = repo.volunteer_upcoming_missions(db, uid)
    upcoming = [
        VolunteerUpcomingMission(
            id_mission=m.id_mission,
            title=m.title,
            start_at=m.start_at,
            finish_at=m.finish_at,
            status=m.status,
            event=(VolunteerMissionEvent(id_event=e.id_event, title=e.title) if e else None),
        )
        for m, e in upcoming_rows
    ]

    completed = repo.volunteer_completed_missions(db, uid, from_, to)
    estimated_hours = Decimal("0")
    for m in completed:
        if m.start_at and m.finish_at:
            delta = m.finish_at - m.start_at
            estimated_hours += Decimal(delta.total_seconds()) / Decimal(3600)

    my_missions_block = VolunteerMyMissionsBlock(
        upcoming=upcoming,
        pending_sign_ins_count=repo.volunteer_pending_sign_ins_count(db, uid),
        canceled_sign_ins_count=repo.volunteer_canceled_sign_ins_count(db, uid),
        completed_count=len(completed),
        estimated_hours=estimated_hours.quantize(Decimal("0.01")),
    )

    avail_rows = repo.available_missions_for_user(db, uid)
    available_block = AvailableMissionsBlock(
        count=len(avail_rows),
        next=[
            AvailableMissionItem(
                id_mission=m.id_mission,
                title=m.title,
                start_at=m.start_at,
                seat_number=m.seat_number,
                seats_left=seats_left,
                required_skills=list(m.required_skills or []),
            )
            for m, _, seats_left in avail_rows
        ],
    )

    upcoming_events = [
        VolunteerEventItem(id_event=e.id_event, title=e.title, event_at=e.event_at, place=e.place)
        for e in repo.volunteer_upcoming_events(db, uid)
    ]

    canceled = [
        VolunteerCanceledMission(id_mission=m.id_mission, title=m.title, start_at=m.start_at)
        for m in repo.volunteer_recently_canceled_missions(db, uid)
    ]

    return VolunteerDashboardOut(
        generated_at=now,
        notifications=_notification_block(db, uid),
        my_missions=my_missions_block,
        available_missions=available_block,
        upcoming_events=upcoming_events,
        recently_canceled_missions=canceled,
    )
