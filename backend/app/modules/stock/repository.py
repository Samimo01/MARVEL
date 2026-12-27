"""Accès aux données du module stock."""

from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.modules.natural_donations.models import NaturalDonItem, ObjectType
from app.modules.stock.models import Stock


def get_object_type_for_update(session: Session, object_type_id: UUID) -> ObjectType | None:
    return session.scalar(
        select(ObjectType).where(ObjectType.id_object == object_type_id).with_for_update()
    )


def get_stock_by_object_type_id(session: Session, object_type_id: UUID) -> Stock | None:
    return session.scalar(select(Stock).where(Stock.id_object == object_type_id))


def add_stock(session: Session, stock: Stock) -> None:
    session.add(stock)
    session.flush()


def get_stock_by_id(session: Session, stock_id: UUID) -> tuple[Stock, str | None] | None:
    return session.execute(
        select(Stock, ObjectType.name)
        .outerjoin(ObjectType, ObjectType.id_object == Stock.id_object)
        .where(Stock.id_stock == stock_id)
    ).one_or_none()


def get_stock_for_update(session: Session, stock_id: UUID) -> Stock | None:
    return session.scalar(select(Stock).where(Stock.id_stock == stock_id).with_for_update())


def delete_stock(session: Session, stock: Stock) -> None:
    session.delete(stock)


def list_stock_items(
    session: Session,
    *,
    object_type_id: UUID | None = None,
    category: str | None = None,
    search: str | None = None,
) -> list[tuple[Stock, str | None]]:
    statement = (
        select(Stock, ObjectType.name)
        .outerjoin(ObjectType, ObjectType.id_object == Stock.id_object)
        .order_by(ObjectType.name, Stock.title, Stock.id_stock)
    )
    if object_type_id is not None:
        statement = statement.where(Stock.id_object == object_type_id)
    if category is not None:
        statement = statement.where(ObjectType.name == category)
    if search is not None:
        search_pattern = f"%{search}%"
        statement = statement.where(
            or_(
                Stock.title.ilike(search_pattern),
                ObjectType.name.ilike(search_pattern),
            )
        )
    return list(session.execute(statement).all())


# ============================================================
# STK-07 : lister les NaturalDonItem rangés dans un stock
# ============================================================
def list_natural_don_items_for_stock(
    session: Session,
    stock_id: UUID,
    *,
    search: str | None = None,
) -> list[NaturalDonItem]:
    statement = (
        select(NaturalDonItem)
        .where(NaturalDonItem.id_stock == stock_id)
        .order_by(NaturalDonItem.created_at.desc(), NaturalDonItem.id_nat.desc())
    )
    if search:
        pattern = f"%{search}%"
        statement = statement.where(NaturalDonItem.description.ilike(pattern))
    return list(session.scalars(statement).all())
