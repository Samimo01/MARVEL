"""Accès aux données du module distributions."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.modules.distributions.models import Distribution
from app.modules.stock.models import Stock


def get_distribution(
    session: Session,
    distribution_id: UUID,
    *,
    for_update: bool = False,
) -> Distribution | None:
    statement = (
        select(Distribution)
        .where(Distribution.id_distribution == distribution_id)
        .options(selectinload(Distribution.lines))
    )

    if for_update:
        statement = statement.with_for_update()

    return session.scalar(statement)


def list_distributions(
    session: Session,
    *,
    status: str | None = None,
    id_ben_file: UUID | None = None,
    date_from=None,
    date_to=None,
) -> list[Distribution]:
    statement = select(Distribution).order_by(
        Distribution.created_at.desc()
    )

    if status:
        statement = statement.where(Distribution.status == status)

    if id_ben_file:
        statement = statement.where(
            Distribution.id_ben_file == id_ben_file
        )

    if date_from:
        statement = statement.where(
            Distribution.distribution_date >= date_from
        )

    if date_to:
        statement = statement.where(
            Distribution.distribution_date <= date_to
        )

    return list(session.scalars(statement).all())


def get_stock(
    session: Session,
    stock_id: UUID,
    *,
    for_update: bool = False,
) -> Stock | None:
    statement = select(Stock).where(Stock.id_stock == stock_id)

    if for_update:
        statement = statement.with_for_update()

    return session.scalar(statement)