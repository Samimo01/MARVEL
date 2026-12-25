"""Accès aux données du module distributions."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.modules.distributions.models import Distribution
from app.modules.requests.models import BeneficiaryFile, HelpRequest
from app.modules.stock.models import Stock


def get_distribution(
    session: Session,
    distribution_id: UUID,
    *,
    for_update: bool = False,
) -> Distribution | None:
    statement = (
        select(Distribution)
        .options(selectinload(Distribution.lines))
        .where(Distribution.id_distribution == distribution_id)
    )

    if for_update:
        statement = statement.with_for_update()

    return session.scalar(statement)


def list_distributions(
    session: Session,
    *,
    status: str | None = None,
    id_ben_file: UUID | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> list[Distribution]:
    statement = (
        select(Distribution)
        .options(selectinload(Distribution.lines))
        .order_by(
            Distribution.created_at.desc(),
            Distribution.id_distribution,
        )
    )

    if status is not None:
        statement = statement.where(
            Distribution.status == status
        )

    if id_ben_file is not None:
        statement = statement.where(
            Distribution.id_ben_file == id_ben_file
        )

    # Les filtres portent sur la date planifiée (planned_at).
    if date_from is not None:
        statement = statement.where(
            Distribution.distribution_date >= date_from
        )

    if date_to is not None:
        statement = statement.where(
            Distribution.distribution_date <= date_to
        )

    return list(session.scalars(statement).all())


def get_beneficiary_file(
    session: Session,
    beneficiary_file_id: UUID,
) -> BeneficiaryFile | None:
    return session.get(
        BeneficiaryFile,
        beneficiary_file_id,
    )


def get_beneficiary_user_id(
    session: Session,
    beneficiary_file_id: UUID,
) -> UUID | None:
    statement = (
        select(HelpRequest.id_user_request)
        .join(
            BeneficiaryFile,
            BeneficiaryFile.id_help_req == HelpRequest.id_help_req,
        )
        .where(
            BeneficiaryFile.id_ben_file == beneficiary_file_id
        )
    )

    return session.scalar(statement)


def get_stock(
    session: Session,
    stock_id: UUID,
    *,
    for_update: bool = False,
) -> Stock | None:
    statement = select(Stock).where(
        Stock.id_stock == stock_id
    )

    if for_update:
        statement = statement.with_for_update()

    return session.scalar(statement)
