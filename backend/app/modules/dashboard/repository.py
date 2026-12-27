"""Requêtes SQLAlchemy du module dashboard."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.campaigns.models import Campaign
from app.modules.financial_donations.models import FinancialDon
from app.modules.natural_donations.models import (
    Collect,
    NaturalDon,
    NaturalDonItem,
    ObjectType,
)
from app.modules.requests.models import HelpRequest, VolunteerRequest
from app.modules.volunteers.models import SignIn


# ============================================================
# Dons financiers
# ============================================================
def financial_donations_total(db: Session) -> tuple[Decimal, int]:
    """Retourne (SUM(amount), COUNT) des dons Success."""
    stmt = select(
        func.coalesce(func.sum(FinancialDon.amount), Decimal("0")),
        func.count(FinancialDon.id_don_f),
    ).where(FinancialDon.status == "Success")
    row = db.execute(stmt).one()
    return Decimal(row[0] or 0), int(row[1] or 0)


def _to_strftime(value, fmt: str) -> str:
    """Convertit datetime ou str ISO en string formatée."""
    if hasattr(value, "strftime"):
        return value.strftime(fmt)
    # value est déjà une string ("YYYY-MM-DD HH:MM:SS" ou "YYYY-MM-DD")
    s = str(value)
    if fmt == "%Y-%m-%d":
        return s[:10]
    if fmt == "%Y-%m":
        return s[:7]
    if fmt == "%Y":
        return s[:4]
    return s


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
# Dons en nature
# ============================================================
def natural_donations_count(db: Session) -> int:
    """Nombre total de natural_dons."""
    stmt = select(func.count(NaturalDon.id_don_n))
    return int(db.scalar(stmt) or 0)


def natural_donations_by_category(
    db: Session,
) -> list[tuple[UUID, str, Decimal]]:
    """
    Retourne [(id_object, name, SUM(received_quantity)), ...]
    trié par quantity décroissante.
    """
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
# Campagnes
# ============================================================
def active_campaigns_count(db: Session) -> int:
    stmt = select(func.count(Campaign.id_campaign)).where(Campaign.status == "In_progress")
    return int(db.scalar(stmt) or 0)


# ============================================================
# Actions en attente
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
# Activité récente (10 dernières par source)
# ============================================================
def recent_natural_dons(db: Session, limit: int = 10) -> list[NaturalDon]:
    stmt = select(NaturalDon).order_by(NaturalDon.created_at.desc()).limit(limit)
    return list(db.scalars(stmt).all())


def natural_don_item_names_for_dons(
    db: Session,
    don_ids: list[UUID],
) -> dict[UUID, list[str]]:
    """Retourne {id_don_n: [nom_type_objet, ...]} pour les dons donnés."""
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
