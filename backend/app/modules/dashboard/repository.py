"""Requêtes SQLAlchemy du module dashboard."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import UUID

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.modules.auth.models import Role, RoleAssignment
from app.modules.campaigns.models import Campaign, Event
from app.modules.distributions.models import Distribution, DistributionLine
from app.modules.financial_donations.models import FinancialDon
from app.modules.natural_donations.models import (
    Collect,
    NaturalDon,
    NaturalDonItem,
    ObjectType,
)
from app.modules.notifications.models import Notification
from app.modules.requests.models import (
    BeneficiaryFile,
    HelpRequest,
    VolunteerRequest,
)
from app.modules.stock.models import Stock
from app.modules.treasury.models import Fund
from app.modules.volunteers.models import Mission, SignIn


# ============================================================
# Helpers
# ============================================================
def _to_strftime(value, fmt: str) -> str:
    """Convertit datetime ou str ISO en string formatée."""
    if hasattr(value, "strftime"):
        return value.strftime(fmt)
    s = str(value)
    if fmt == "%Y-%m-%d":
        return s[:10]
    if fmt == "%Y-%m":
        return s[:7]
    if fmt == "%Y":
        return s[:4]
    return s


# ============================================================
# ADM-01 : Dons financiers
# ============================================================
def financial_donations_total(db: Session) -> tuple[Decimal, int]:
    """Retourne (SUM(amount), COUNT) des dons Success (toutes périodes)."""
    stmt = select(
        func.coalesce(func.sum(FinancialDon.amount), Decimal("0")),
        func.count(FinancialDon.id_don_f),
    ).where(FinancialDon.status == "Success")
    row = db.execute(stmt).one()
    return Decimal(row[0] or 0), int(row[1] or 0)


def financial_donations_daily(
    db: Session,
    *,
    date_from: datetime,
) -> list[tuple[str, Decimal]]:
    date_col = func.coalesce(FinancialDon.paid_at, FinancialDon.created_at)
    day_col = func.date_trunc("day", date_col)
    stmt = (
        select(day_col, func.coalesce(func.sum(FinancialDon.amount), Decimal("0")))
        .where(FinancialDon.status == "Success")
        .where(date_col >= date_from)
        .group_by(day_col)
        .order_by(day_col)
    )
    return [
        (_to_strftime(row[0], "%Y-%m-%d"), Decimal(row[1] or 0)) for row in db.execute(stmt).all()
    ]


def financial_donations_monthly(
    db: Session,
    *,
    date_from: datetime,
) -> list[tuple[str, Decimal]]:
    date_col = func.coalesce(FinancialDon.paid_at, FinancialDon.created_at)
    month_col = func.date_trunc("month", date_col)
    stmt = (
        select(month_col, func.coalesce(func.sum(FinancialDon.amount), Decimal("0")))
        .where(FinancialDon.status == "Success")
        .where(date_col >= date_from)
        .group_by(month_col)
        .order_by(month_col)
    )
    return [(_to_strftime(row[0], "%Y-%m"), Decimal(row[1] or 0)) for row in db.execute(stmt).all()]


def financial_donations_yearly(
    db: Session,
    *,
    date_from: datetime,
) -> list[tuple[str, Decimal]]:
    date_col = func.coalesce(FinancialDon.paid_at, FinancialDon.created_at)
    year_col = func.date_trunc("year", date_col)
    stmt = (
        select(year_col, func.coalesce(func.sum(FinancialDon.amount), Decimal("0")))
        .where(FinancialDon.status == "Success")
        .where(date_col >= date_from)
        .group_by(year_col)
        .order_by(year_col)
    )
    return [(_to_strftime(row[0], "%Y"), Decimal(row[1] or 0)) for row in db.execute(stmt).all()]


# ============================================================
# ADM-01 : Dons en nature
# ============================================================
def natural_donations_count(db: Session) -> int:
    stmt = select(func.count(NaturalDon.id_don_n))
    return int(db.scalar(stmt) or 0)


def natural_donations_by_category(
    db: Session,
) -> list[tuple[UUID, str, Decimal]]:
    stmt = (
        select(
            ObjectType.id_object,
            ObjectType.name,
            func.coalesce(func.sum(NaturalDonItem.received_quantity), Decimal("0")),
        )
        .join(NaturalDonItem, NaturalDonItem.id_object == ObjectType.id_object)
        .where(NaturalDonItem.received_quantity.is_not(None))
        .group_by(ObjectType.id_object, ObjectType.name)
        .order_by(func.coalesce(func.sum(NaturalDonItem.received_quantity), Decimal("0")).desc())
    )
    return [(row[0], row[1], Decimal(row[2] or 0)) for row in db.execute(stmt).all()]


# ============================================================
# ADM-01 : Campagnes
# ============================================================
def active_campaigns_count(db: Session) -> int:
    stmt = select(func.count(Campaign.id_campaign)).where(Campaign.status == "In_progress")
    return int(db.scalar(stmt) or 0)


# ============================================================
# ADM-01 : Actions en attente
# ============================================================
def pending_help_requests_count(db: Session) -> int:
    stmt = select(func.count(HelpRequest.id_help_req)).where(
        HelpRequest.status.in_(["Submissive", "In_progress", "Incomplete"])
    )
    return int(db.scalar(stmt) or 0)


def pending_volunteer_requests_count(db: Session) -> int:
    stmt = select(func.count(VolunteerRequest.id_volunt_req)).where(
        VolunteerRequest.status.in_(["Submissive", "In_progress", "Incomplete"])
    )
    return int(db.scalar(stmt) or 0)


def pending_natural_donations_count(db: Session) -> int:
    stmt = select(func.count(NaturalDon.id_don_n)).where(NaturalDon.status == "Declare")
    return int(db.scalar(stmt) or 0)


def pending_sign_ins_count(db: Session) -> int:
    stmt = (
        select(func.count())
        .select_from(SignIn)
        .where(
            SignIn.is_validated.is_(False),
            SignIn.is_canceled.is_(False),
        )
    )
    return int(db.scalar(stmt) or 0)


# ============================================================
# ADM-01 : Activité récente
# ============================================================
def recent_natural_dons(db: Session, limit: int = 10) -> list[NaturalDon]:
    stmt = select(NaturalDon).order_by(NaturalDon.created_at.desc()).limit(limit)
    return list(db.scalars(stmt).all())


def natural_don_item_names_for_dons(
    db: Session,
    don_ids: list[UUID],
) -> dict[UUID, list[str]]:
    if not don_ids:
        return {}
    stmt = (
        select(NaturalDonItem.id_don_n, ObjectType.name)
        .join(ObjectType, ObjectType.id_object == NaturalDonItem.id_object)
        .where(NaturalDonItem.id_don_n.in_(don_ids))
    )
    result: dict[UUID, list[str]] = {}
    for don_id, name in db.execute(stmt).all():
        result.setdefault(don_id, []).append(name)
    return result


def recent_active_campaigns(db: Session, limit: int = 10) -> list[Campaign]:
    stmt = (
        select(Campaign)
        .where(Campaign.status == "In_progress")
        .order_by(Campaign.updated_at.desc())
        .limit(limit)
    )
    return list(db.scalars(stmt).all())


def recent_done_collects(db: Session, limit: int = 10) -> list[Collect]:
    stmt = (
        select(Collect)
        .where(Collect.status == "Done")
        .where(Collect.planned_at.is_not(None))
        .order_by(Collect.planned_at.desc())
        .limit(limit)
    )
    return list(db.scalars(stmt).all())


# ============================================================
# Bloc commun : notifications
# ============================================================
def notification_block(db: Session, user_id: UUID) -> tuple[int, list[Notification]]:
    unread = int(
        db.scalar(
            select(func.count(Notification.id_notif)).where(
                Notification.id_user == user_id,
                Notification.is_read.is_(False),
            )
        )
        or 0
    )
    latest = list(
        db.scalars(
            select(Notification)
            .where(Notification.id_user == user_id)
            .order_by(Notification.created_at.desc())
            .limit(5)
        ).all()
    )
    return unread, latest


# ============================================================
# DSH-00 : Rôles de l'utilisateur
# ============================================================
def user_role_names(db: Session, user_id: UUID) -> list[str]:
    stmt = (
        select(Role.role_name)
        .join(RoleAssignment, RoleAssignment.id_role == Role.id_role)
        .where(
            RoleAssignment.id_user == user_id,
            RoleAssignment.assignment_type == "assigned",
        )
    )
    return [str(r) for r in db.scalars(stmt).all()]


# ============================================================
# DSH-01 : Stock_Manager
# ============================================================
def stock_stats(db: Session) -> tuple[int, int, int, list[tuple[Stock, Decimal | None]]]:
    """Retourne (total, out_of_stock, below_limit, critical)."""
    total = int(db.scalar(select(func.count(Stock.id_stock))) or 0)
    out_of_stock = int(
        db.scalar(select(func.count(Stock.id_stock)).where(Stock.available_quantity == 0)) or 0
    )
    below_limit = int(
        db.scalar(
            select(func.count(Stock.id_stock)).where(
                Stock.limit_alert.is_not(None),
                Stock.available_quantity <= Stock.limit_alert,
            )
        )
        or 0
    )
    critical = list(
        db.execute(
            select(Stock, Stock.limit_alert)
            .where(
                Stock.limit_alert.is_not(None),
                Stock.limit_alert > 0,
            )
            .order_by(
                (Stock.available_quantity / Stock.limit_alert).asc(),
                Stock.available_quantity.asc(),
            )
            .limit(5)
        ).all()
    )
    return total, out_of_stock, below_limit, critical


def natural_donations_by_status(db: Session) -> dict[str, int]:
    rows = db.execute(
        select(NaturalDon.status, func.count(NaturalDon.id_don_n)).group_by(NaturalDon.status)
    ).all()
    return {str(k): int(v) for k, v in rows}


def natural_donations_to_plan_collect(db: Session) -> int:
    return int(
        db.scalar(
            select(func.count(NaturalDon.id_don_n)).where(
                NaturalDon.status == "valid",
                NaturalDon.recovery_mode == "Collect",
            )
        )
        or 0
    )


def natural_donations_to_receive(db: Session) -> int:
    return int(
        db.scalar(
            select(func.count(NaturalDon.id_don_n)).where(
                (NaturalDon.status == "Collection_Planned")
                | ((NaturalDon.status == "valid") & (NaturalDon.recovery_mode == "Deposit"))
            )
        )
        or 0
    )


def items_received_not_stocked(db: Session) -> int:
    """Items reçus (received_quantity non null) et conformes, pas encore rangés."""
    return int(
        db.scalar(
            select(func.count(NaturalDonItem.id_nat)).where(
                NaturalDonItem.received_quantity.is_not(None),
                NaturalDonItem.is_compliant.is_(True),
                NaturalDonItem.id_stock.is_(None),
            )
        )
        or 0
    )


def items_non_compliant(db: Session, date_from: datetime, date_to: datetime) -> int:
    return int(
        db.scalar(
            select(func.count(NaturalDonItem.id_nat)).where(
                NaturalDonItem.is_compliant.is_(False),
                NaturalDonItem.created_at >= date_from,
                NaturalDonItem.created_at <= date_to,
            )
        )
        or 0
    )


def items_stocked_quantity(db: Session, date_from: datetime, date_to: datetime) -> Decimal:
    """Quantité reçue des items rangés dans un stock, sur la période."""
    return Decimal(
        db.scalar(
            select(func.coalesce(func.sum(NaturalDonItem.received_quantity), Decimal("0"))).where(
                NaturalDonItem.id_stock.is_not(None),
                NaturalDonItem.created_at >= date_from,
                NaturalDonItem.created_at <= date_to,
            )
        )
        or 0
    )


def collects_upcoming(db: Session, limit: int = 5) -> list[Collect]:
    now = datetime.now(UTC)
    return list(
        db.scalars(
            select(Collect)
            .where(Collect.status == "Planned", Collect.planned_at >= now)
            .order_by(Collect.planned_at.asc())
            .limit(limit)
        ).all()
    )


def collects_late_count(db: Session) -> int:
    now = datetime.now(UTC)
    return int(
        db.scalar(
            select(func.count(Collect.id_collect)).where(
                Collect.status == "Planned", Collect.planned_at < now
            )
        )
        or 0
    )


def distributions_by_status(db: Session) -> dict[str, int]:
    rows = db.execute(
        select(Distribution.status, func.count(Distribution.id_distribution)).group_by(
            Distribution.status
        )
    ).all()
    return {str(k): int(v) for k, v in rows}


def distributions_next_7_days(db: Session, limit: int = 10) -> list[tuple[Distribution, int]]:
    now = datetime.now(UTC)
    until = now + timedelta(days=7)
    lines_count = func.count(DistributionLine.id_distribution_line)
    rows = db.execute(
        select(Distribution, lines_count)
        .join(DistributionLine, DistributionLine.id_distribution == Distribution.id_distribution)
        .where(
            Distribution.status == "Planned",
            Distribution.created_at >= now,
            Distribution.created_at <= until,
        )
        .group_by(Distribution.id_distribution)
        .order_by(Distribution.created_at.asc())
        .limit(limit)
    ).all()
    return [(row[0], int(row[1])) for row in rows]


def distributions_exited_not_confirmed_count(db: Session) -> int:
    return int(
        db.scalar(
            select(func.count(Distribution.id_distribution)).where(Distribution.status == "Exited")
        )
        or 0
    )


def distributions_distributed_quantity(
    db: Session, date_from: datetime, date_to: datetime
) -> Decimal:
    return Decimal(
        db.scalar(
            select(func.coalesce(func.sum(DistributionLine.quantity), Decimal("0")))
            .join(Distribution, Distribution.id_distribution == DistributionLine.id_distribution)
            .where(
                Distribution.status == "Delivered_confirmed",
                Distribution.created_at >= date_from,
                Distribution.created_at <= date_to,
            )
        )
        or 0
    )


# ============================================================
# DSH-02 : Collection_Manager
# ============================================================
def _request_status_counts(db: Session, table) -> dict[str, int]:
    rows = db.execute(select(table.status, func.count()).group_by(table.status)).all()
    return {str(k): int(v) for k, v in rows}


def help_requests_by_status(db: Session) -> dict[str, int]:
    return _request_status_counts(db, HelpRequest)


def help_requests_by_type(db: Session) -> list[tuple[str | None, int]]:
    rows = db.execute(
        select(HelpRequest.help_request_type, func.count(HelpRequest.id_help_req)).group_by(
            HelpRequest.help_request_type
        )
    ).all()
    return [(row[0], int(row[1])) for row in rows]


def volunteer_requests_by_status(db: Session) -> dict[str, int]:
    return _request_status_counts(db, VolunteerRequest)


def requests_to_process_total(db: Session) -> int:
    statuses = ["Submissive", "In_progress", "Incomplete"]
    help_c = int(
        db.scalar(
            select(func.count(HelpRequest.id_help_req)).where(HelpRequest.status.in_(statuses))
        )
        or 0
    )
    vol_c = int(
        db.scalar(
            select(func.count(VolunteerRequest.id_volunt_req)).where(
                VolunteerRequest.status.in_(statuses)
            )
        )
        or 0
    )
    return help_c + vol_c


def requests_oldest_pending_at(db: Session) -> datetime | None:
    statuses = ["Submissive", "In_progress", "Incomplete"]
    a = db.scalar(select(func.min(HelpRequest.request_at)).where(HelpRequest.status.in_(statuses)))
    b = db.scalar(
        select(func.min(VolunteerRequest.request_at)).where(VolunteerRequest.status.in_(statuses))
    )
    values = [v for v in (a, b) if v is not None]
    return min(values) if values else None


def requests_avg_processing_days(
    db: Session, date_from: datetime, date_to: datetime
) -> float | None:
    """Moyenne (reply_at - request_at) en jours pour les demandes répondues dans la période."""
    dialect = db.bind.dialect.name if db.bind is not None else "postgresql"

    if dialect == "sqlite":
        # SQLite : julianday fonctionne
        diff_help = func.julianday(HelpRequest.reply_at) - func.julianday(HelpRequest.request_at)
        diff_vol = func.julianday(VolunteerRequest.reply_at) - func.julianday(
            VolunteerRequest.request_at
        )
    else:
        # PostgreSQL : EXTRACT(EPOCH FROM ...) / 86400
        diff_help = func.extract("epoch", HelpRequest.reply_at - HelpRequest.request_at) / 86400
        diff_vol = (
            func.extract("epoch", VolunteerRequest.reply_at - VolunteerRequest.request_at) / 86400
        )

    v1 = db.scalar(
        select(func.avg(diff_help)).where(
            HelpRequest.reply_at.is_not(None),
            HelpRequest.reply_at >= date_from,
            HelpRequest.reply_at <= date_to,
        )
    )
    v2 = db.scalar(
        select(func.avg(diff_vol)).where(
            VolunteerRequest.reply_at.is_not(None),
            VolunteerRequest.reply_at >= date_from,
            VolunteerRequest.reply_at <= date_to,
        )
    )
    values = [float(v) for v in (v1, v2) if v is not None]
    return round(sum(values) / len(values), 2) if values else None


def requests_acceptance_rate(db: Session, date_from: datetime, date_to: datetime) -> float | None:
    accept = int(
        db.scalar(
            select(func.count(HelpRequest.id_help_req)).where(
                HelpRequest.status == "Accept",
                HelpRequest.reply_at >= date_from,
                HelpRequest.reply_at <= date_to,
            )
        )
        or 0
    ) + int(
        db.scalar(
            select(func.count(VolunteerRequest.id_volunt_req)).where(
                VolunteerRequest.status == "Accept",
                VolunteerRequest.reply_at >= date_from,
                VolunteerRequest.reply_at <= date_to,
            )
        )
        or 0
    )
    refuse = int(
        db.scalar(
            select(func.count(HelpRequest.id_help_req)).where(
                HelpRequest.status == "Refuse",
                HelpRequest.reply_at >= date_from,
                HelpRequest.reply_at <= date_to,
            )
        )
        or 0
    ) + int(
        db.scalar(
            select(func.count(VolunteerRequest.id_volunt_req)).where(
                VolunteerRequest.status == "Refuse",
                VolunteerRequest.reply_at >= date_from,
                VolunteerRequest.reply_at <= date_to,
            )
        )
        or 0
    )
    total = accept + refuse
    return round(accept / total * 100, 2) if total else None


def beneficiary_files_by_status(db: Session) -> dict[str, int]:
    rows = db.execute(
        select(BeneficiaryFile.status, func.count(BeneficiaryFile.id_ben_file)).group_by(
            BeneficiaryFile.status
        )
    ).all()
    return {str(k): int(v) for k, v in rows}


def beneficiary_files_new_count(db: Session, date_from: datetime, date_to: datetime) -> int:
    return int(
        db.scalar(
            select(func.count(BeneficiaryFile.id_ben_file)).where(
                BeneficiaryFile.created_at >= date_from,
                BeneficiaryFile.created_at <= date_to,
            )
        )
        or 0
    )


def campaigns_by_status(db: Session) -> dict[str, int]:
    rows = db.execute(
        select(Campaign.status, func.count(Campaign.id_campaign)).group_by(Campaign.status)
    ).all()
    return {str(k): int(v) for k, v in rows}


def campaigns_ending_soon_count(db: Session) -> int:
    now = datetime.now(UTC)
    until = now + timedelta(days=7)
    return int(
        db.scalar(
            select(func.count(Campaign.id_campaign)).where(
                Campaign.status == "In_progress",
                Campaign.finish_at.is_not(None),
                Campaign.finish_at >= now,
                Campaign.finish_at <= until,
            )
        )
        or 0
    )


def campaigns_active(db: Session, limit: int = 10) -> list[Campaign]:
    return list(
        db.scalars(
            select(Campaign)
            .where(Campaign.status == "In_progress")
            .order_by(Campaign.finish_at.asc().nulls_last())
            .limit(limit)
        ).all()
    )


def campaign_balances(db: Session, campaign_ids: list[UUID]) -> dict[UUID, Decimal]:
    """Somme des dons Success par campagne. Retourne {} si campaign_ids est vide."""
    if not campaign_ids:
        return {}
    rows = db.execute(
        select(
            FinancialDon.id_campaign,
            func.coalesce(func.sum(FinancialDon.amount), Decimal("0")),
        )
        .where(
            FinancialDon.status == "Success",
            FinancialDon.id_campaign.in_(campaign_ids),
        )
        .group_by(FinancialDon.id_campaign)
    ).all()
    return {row[0]: Decimal(row[1] or 0) for row in rows}


def events_upcoming(db: Session, limit: int = 5) -> list[tuple[Event, str | None]]:
    now = datetime.now(UTC)
    rows = db.execute(
        select(Event, Campaign.title)
        .outerjoin(Campaign, Campaign.id_campaign == Event.id_campaign)
        .where(Event.event_at >= now)
        .order_by(Event.event_at.asc())
        .limit(limit)
    ).all()
    return [(row[0], row[1]) for row in rows]


def missions_by_status(db: Session) -> dict[str, int]:
    rows = db.execute(
        select(Mission.status, func.count(Mission.id_mission)).group_by(Mission.status)
    ).all()
    return {str(k): int(v) for k, v in rows}


def missions_next(db: Session, limit: int = 5) -> list[tuple[Mission, int]]:
    now = datetime.now(UTC)
    validated = func.count(SignIn.id_user)
    rows = db.execute(
        select(Mission, validated)
        .outerjoin(
            SignIn,
            (SignIn.id_mission == Mission.id_mission)
            & (SignIn.is_validated.is_(True))
            & (SignIn.is_canceled.is_(False)),
        )
        .where(
            Mission.status.in_(["Publish", "Complete"]),
            Mission.start_at >= now,
        )
        .group_by(Mission.id_mission)
        .order_by(Mission.start_at.asc())
        .limit(limit)
    ).all()
    return [(row[0], int(row[1] or 0)) for row in rows]


def missions_fill_rate(db: Session) -> float | None:
    now = datetime.now(UTC)
    total_seats = db.scalar(
        select(func.coalesce(func.sum(Mission.seat_number), 0)).where(
            Mission.status.in_(["Publish", "Complete"]),
            Mission.start_at >= now,
            Mission.seat_number.is_not(None),
        )
    )
    total_valid = db.scalar(
        select(func.count(SignIn.id_user))
        .join(Mission, Mission.id_mission == SignIn.id_mission)
        .where(
            Mission.status.in_(["Publish", "Complete"]),
            Mission.start_at >= now,
            SignIn.is_validated.is_(True),
            SignIn.is_canceled.is_(False),
        )
    )
    if not total_seats:
        return None
    return round(float(total_valid or 0) / float(total_seats) * 100, 2)


def missions_understaffed_48h_count(db: Session) -> int:
    now = datetime.now(UTC)
    until = now + timedelta(hours=48)
    rows = db.execute(
        select(Mission.id_mission, Mission.seat_number, func.count(SignIn.id_user))
        .outerjoin(
            SignIn,
            (SignIn.id_mission == Mission.id_mission)
            & (SignIn.is_validated.is_(True))
            & (SignIn.is_canceled.is_(False)),
        )
        .where(
            Mission.status == "Publish",
            Mission.start_at >= now,
            Mission.start_at <= until,
            Mission.seat_number.is_not(None),
        )
        .group_by(Mission.id_mission, Mission.seat_number)
    ).all()
    count = 0
    for row in rows:
        if int(row[2] or 0) < int(row[1]):
            count += 1
    return count


def sign_ins_to_validate_count(db: Session) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(SignIn)
            .where(
                SignIn.is_validated.is_(False),
                SignIn.is_canceled.is_(False),
            )
        )
        or 0
    )


def volunteers_active_count(db: Session) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(RoleAssignment)
            .join(Role, Role.id_role == RoleAssignment.id_role)
            .where(
                Role.role_name == "Volunteer",
                RoleAssignment.assignment_type == "assigned",
            )
        )
        or 0
    )


def collects_upcoming_count(db: Session) -> int:
    now = datetime.now(UTC)
    return int(
        db.scalar(
            select(func.count(Collect.id_collect)).where(
                Collect.status == "Planned", Collect.planned_at >= now
            )
        )
        or 0
    )


# ============================================================
# DSH-03 : Treasurer
# ============================================================
def donations_success_between(
    db: Session, date_from: datetime, date_to: datetime
) -> tuple[Decimal, int, int, Decimal | None, Decimal | None]:
    date_col = func.coalesce(FinancialDon.paid_at, FinancialDon.created_at)
    total = db.scalar(
        select(func.coalesce(func.sum(FinancialDon.amount), Decimal("0"))).where(
            FinancialDon.status == "Success",
            date_col >= date_from,
            date_col <= date_to,
        )
    )
    count = db.scalar(
        select(func.count(FinancialDon.id_don_f)).where(
            FinancialDon.status == "Success",
            date_col >= date_from,
            date_col <= date_to,
        )
    )
    anonymous = db.scalar(
        select(func.count(FinancialDon.id_don_f)).where(
            FinancialDon.status == "Success",
            FinancialDon.is_anonymous.is_(True),
            date_col >= date_from,
            date_col <= date_to,
        )
    )
    avg = db.scalar(
        select(func.avg(FinancialDon.amount)).where(
            FinancialDon.status == "Success",
            date_col >= date_from,
            date_col <= date_to,
        )
    )
    max_ = db.scalar(
        select(func.max(FinancialDon.amount)).where(
            FinancialDon.status == "Success",
            date_col >= date_from,
            date_col <= date_to,
        )
    )
    return (
        Decimal(total or 0),
        int(count or 0),
        int(anonymous or 0),
        Decimal(avg) if avg is not None else None,
        Decimal(max_) if max_ is not None else None,
    )


def donations_pending(db: Session) -> tuple[int, Decimal]:
    count = db.scalar(
        select(func.count(FinancialDon.id_don_f)).where(FinancialDon.status == "Pending")
    )
    amount = db.scalar(
        select(func.coalesce(func.sum(FinancialDon.amount), Decimal("0"))).where(
            FinancialDon.status == "Pending"
        )
    )
    return int(count or 0), Decimal(amount or 0)


def donations_failure_between(
    db: Session, date_from: datetime, date_to: datetime
) -> tuple[int, list[tuple[str, int]]]:
    date_col = func.coalesce(FinancialDon.paid_at, FinancialDon.created_at)
    count = db.scalar(
        select(func.count(FinancialDon.id_don_f)).where(
            FinancialDon.status == "Failure",
            date_col >= date_from,
            date_col <= date_to,
        )
    )
    reasons = db.execute(
        select(FinancialDon.failure_reason, func.count(FinancialDon.id_don_f))
        .where(
            FinancialDon.status == "Failure",
            FinancialDon.failure_reason.is_not(None),
            date_col >= date_from,
            date_col <= date_to,
        )
        .group_by(FinancialDon.failure_reason)
        .order_by(func.count(FinancialDon.id_don_f).desc())
        .limit(5)
    ).all()
    return int(count or 0), [(str(r[0]), int(r[1])) for r in reasons]


def donations_monthly(db: Session, date_from: datetime) -> list[tuple[str, Decimal, int]]:
    date_col = func.coalesce(FinancialDon.paid_at, FinancialDon.created_at)
    month_col = func.date_trunc("month", date_col)
    rows = db.execute(
        select(
            month_col,
            func.coalesce(func.sum(FinancialDon.amount), Decimal("0")),
            func.count(FinancialDon.id_don_f),
        )
        .where(FinancialDon.status == "Success", date_col >= date_from)
        .group_by(month_col)
        .order_by(month_col)
    ).all()
    return [(_to_strftime(r[0], "%Y-%m"), Decimal(r[1] or 0), int(r[2] or 0)) for r in rows]


def funds_total(db: Session) -> Decimal:
    return Decimal(db.scalar(select(func.coalesce(func.sum(Fund.amount), Decimal("0")))) or 0)


def funds_period_total(db: Session, date_from: datetime, date_to: datetime) -> Decimal:
    return Decimal(
        db.scalar(
            select(func.coalesce(func.sum(Fund.amount), Decimal("0"))).where(
                Fund.transaction_at >= date_from,
                Fund.transaction_at <= date_to,
            )
        )
        or 0
    )


def funds_by_category(
    db: Session, date_from: datetime, date_to: datetime
) -> list[tuple[str, Decimal]]:
    rows = db.execute(
        select(Fund.category, func.coalesce(func.sum(Fund.amount), Decimal("0")))
        .where(Fund.transaction_at >= date_from, Fund.transaction_at <= date_to)
        .group_by(Fund.category)
        .order_by(func.coalesce(func.sum(Fund.amount), Decimal("0")).desc())
    ).all()
    return [(str(r[0]) if r[0] is not None else "Non catégorisé", Decimal(r[1] or 0)) for r in rows]


def funds_monthly(db: Session, date_from: datetime) -> list[tuple[str, Decimal]]:
    month_col = func.date_trunc("month", Fund.transaction_at)
    rows = db.execute(
        select(month_col, func.coalesce(func.sum(Fund.amount), Decimal("0")))
        .where(Fund.transaction_at >= date_from)
        .group_by(month_col)
        .order_by(month_col)
    ).all()
    return [(_to_strftime(r[0], "%Y-%m"), Decimal(r[1] or 0)) for r in rows]


def funds_without_proof_count(db: Session) -> int:
    return int(
        db.scalar(
            select(func.count(Fund.id_fund)).where(
                (Fund.justificative.is_(None)) | (Fund.justificative == "")
            )
        )
        or 0
    )


def funds_latest(db: Session, limit: int = 10) -> list[tuple[Fund, str | None]]:
    rows = db.execute(
        select(Fund, Event.title)
        .outerjoin(Event, Event.id_event == Fund.id_event)
        .order_by(Fund.transaction_at.desc())
        .limit(limit)
    ).all()
    return [(r[0], r[1]) for r in rows]


def campaign_donor_stats(db: Session) -> list[dict]:
    rows = db.execute(
        select(
            Campaign.id_campaign,
            Campaign.title,
            Campaign.status,
            Campaign.goal,
            func.coalesce(
                func.sum(case((FinancialDon.status == "Success", FinancialDon.amount), else_=0)),
                Decimal("0"),
            ).label("balance"),
            func.count(
                func.distinct(
                    case(
                        (
                            (FinancialDon.status == "Success")
                            & (FinancialDon.id_user.is_not(None))
                            & (FinancialDon.is_anonymous.is_(False)),
                            FinancialDon.id_user,
                        ),
                        else_=None,
                    )
                )
            ).label("donors_count"),
            func.count(
                case(
                    (
                        (FinancialDon.status == "Success")
                        & (
                            (FinancialDon.id_user.is_(None)) | (FinancialDon.is_anonymous.is_(True))
                        ),
                        FinancialDon.id_don_f,
                    ),
                    else_=None,
                )
            ).label("anonymous_count"),
            func.coalesce(
                func.sum(case((FinancialDon.status == "Pending", FinancialDon.amount), else_=0)),
                Decimal("0"),
            ).label("pending_amount"),
        )
        .outerjoin(FinancialDon, FinancialDon.id_campaign == Campaign.id_campaign)
        .group_by(Campaign.id_campaign, Campaign.title, Campaign.status, Campaign.goal)
        .order_by(
            func.coalesce(
                func.sum(case((FinancialDon.status == "Success", FinancialDon.amount), else_=0)),
                Decimal("0"),
            ).desc()
        )
        .limit(20)
    ).all()
    return [
        {
            "id_campaign": r[0],
            "title": r[1],
            "status": r[2],
            "goal": r[3],
            "balance": Decimal(r[4] or 0),
            "donors_count": int(r[5] or 0),
            "anonymous_count": int(r[6] or 0),
            "pending_amount": Decimal(r[7] or 0),
        }
        for r in rows
    ]


def event_expenses(db: Session, limit: int = 10) -> list[tuple[Event, str | None, Decimal]]:
    rows = db.execute(
        select(Event, Campaign.title, func.coalesce(func.sum(Fund.amount), Decimal("0")))
        .outerjoin(Fund, Fund.id_event == Event.id_event)
        .outerjoin(Campaign, Campaign.id_campaign == Event.id_campaign)
        .group_by(Event.id_event, Event.title, Campaign.title)
        .order_by(func.coalesce(func.sum(Fund.amount), Decimal("0")).desc())
        .limit(limit)
    ).all()
    return [(r[0], r[1], Decimal(r[2] or 0)) for r in rows]


# ============================================================
# DSH-04 : Beneficiary (filtré par user_id)
# ============================================================
def beneficiary_help_requests(db: Session, user_id: UUID) -> list[HelpRequest]:
    return list(
        db.scalars(
            select(HelpRequest)
            .where(HelpRequest.id_user_request == user_id)
            .order_by(HelpRequest.request_at.desc())
        ).all()
    )


def beneficiary_file_for_user(db: Session, user_id: UUID) -> BeneficiaryFile | None:
    return db.scalar(
        select(BeneficiaryFile)
        .join(HelpRequest, HelpRequest.id_help_req == BeneficiaryFile.id_help_req)
        .where(HelpRequest.id_user_request == user_id)
        .order_by(BeneficiaryFile.created_at.desc())
        .limit(1)
    )


def beneficiary_distributions(db: Session, file_id: UUID) -> list[Distribution]:
    return list(
        db.scalars(
            select(Distribution)
            .where(Distribution.id_ben_file == file_id)
            .order_by(Distribution.created_at.desc().nulls_last())
        ).all()
    )


def distribution_lines_with_titles(
    db: Session, dist_ids: list[UUID]
) -> dict[UUID, list[tuple[str, Decimal]]]:
    if not dist_ids:
        return {}
    rows = db.execute(
        select(DistributionLine.id_distribution, Stock.title, DistributionLine.quantity)
        .join(Stock, Stock.id_stock == DistributionLine.id_stock)
        .where(DistributionLine.id_distribution.in_(dist_ids))
    ).all()
    result: dict[UUID, list[tuple[str, Decimal]]] = {}
    for dist_id, title, qty in rows:
        result.setdefault(dist_id, []).append((title, Decimal(qty)))
    return result


def distribution_lines_count_map(db: Session, dist_ids: list[UUID]) -> dict[UUID, int]:
    if not dist_ids:
        return {}
    rows = db.execute(
        select(
            DistributionLine.id_distribution,
            func.count(DistributionLine.id_distribution_line),
        )
        .where(DistributionLine.id_distribution.in_(dist_ids))
        .group_by(DistributionLine.id_distribution)
    ).all()
    return {r[0]: int(r[1]) for r in rows}


# ============================================================
# DSH-05 : Volunteer (filtré par user_id)
# ============================================================
def volunteer_upcoming_missions(
    db: Session, user_id: UUID, limit: int = 10
) -> list[tuple[Mission, Event | None]]:
    now = datetime.now(UTC)
    rows = db.execute(
        select(Mission, Event)
        .join(SignIn, SignIn.id_mission == Mission.id_mission)
        .outerjoin(Event, Event.id_event == Mission.id_event)
        .where(
            SignIn.id_user == user_id,
            SignIn.is_validated.is_(True),
            SignIn.is_canceled.is_(False),
            Mission.start_at >= now,
        )
        .order_by(Mission.start_at.asc())
        .limit(limit)
    ).all()
    return [(r[0], r[1]) for r in rows]


def volunteer_pending_sign_ins_count(db: Session, user_id: UUID) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(SignIn)
            .where(
                SignIn.id_user == user_id,
                SignIn.is_validated.is_(False),
                SignIn.is_canceled.is_(False),
            )
        )
        or 0
    )


def volunteer_canceled_sign_ins_count(db: Session, user_id: UUID) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(SignIn)
            .where(SignIn.id_user == user_id, SignIn.is_canceled.is_(True))
        )
        or 0
    )


def volunteer_completed_missions(
    db: Session, user_id: UUID, date_from: datetime, date_to: datetime
) -> list[Mission]:
    return list(
        db.scalars(
            select(Mission)
            .join(SignIn, SignIn.id_mission == Mission.id_mission)
            .where(
                SignIn.id_user == user_id,
                SignIn.is_validated.is_(True),
                SignIn.is_canceled.is_(False),
                Mission.status == "Finished",
                Mission.finish_at >= date_from,
                Mission.finish_at <= date_to,
            )
        ).all()
    )


def available_missions_for_user(
    db: Session, user_id: UUID, limit: int = 5
) -> list[tuple[Mission, int, int | None]]:
    now = datetime.now(UTC)
    active_subq = select(SignIn.id_mission).where(
        SignIn.id_user == user_id, SignIn.is_canceled.is_(False)
    )
    seats_valid = func.count(SignIn.id_user)
    rows = db.execute(
        select(Mission, seats_valid, Mission.seat_number)
        .outerjoin(
            SignIn,
            (SignIn.id_mission == Mission.id_mission)
            & (SignIn.is_validated.is_(True))
            & (SignIn.is_canceled.is_(False)),
        )
        .where(
            Mission.status == "Publish",
            Mission.start_at >= now,
            ~Mission.id_mission.in_(active_subq),
        )
        .group_by(Mission.id_mission, Mission.seat_number)
        .order_by(Mission.start_at.asc())
    ).all()
    result = []
    for mission, valid_count, seat_number in rows:
        seats_left = (
            None if seat_number is None else max(int(seat_number) - int(valid_count or 0), 0)
        )
        if seats_left is None or seats_left > 0:
            result.append((mission, int(valid_count or 0), seats_left))
        if len(result) >= limit:
            break
    return result


def volunteer_upcoming_events(db: Session, user_id: UUID, limit: int = 5) -> list[Event]:
    now = datetime.now(UTC)
    return list(
        db.scalars(
            select(Event)
            .distinct()
            .join(Mission, Mission.id_event == Event.id_event)
            .join(SignIn, SignIn.id_mission == Mission.id_mission)
            .where(
                SignIn.id_user == user_id,
                SignIn.is_canceled.is_(False),
                Mission.start_at >= now,
                Event.event_at >= now,
            )
            .order_by(Event.event_at.asc())
            .limit(limit)
        ).all()
    )


def volunteer_recently_canceled_missions(
    db: Session, user_id: UUID, limit: int = 5
) -> list[Mission]:
    return list(
        db.scalars(
            select(Mission)
            .join(SignIn, SignIn.id_mission == Mission.id_mission)
            .where(SignIn.id_user == user_id, Mission.status == "Canceled")
            .order_by(Mission.start_at.desc())
            .limit(limit)
        ).all()
    )
