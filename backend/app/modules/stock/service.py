"""Logique métier du module stock."""

from uuid import UUID

from sqlalchemy import Uuid, bindparam, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.stock import repository as stock_repo
from app.modules.stock.models import Stock
from app.modules.stock.schemas import (
    StockCreate,
    StockItemOut,
    StockNaturalDonItemOut,
    StockQuantityAdjustment,
    StockUpdate,
)


class StockObjectTypeNotFoundError(Exception):
    pass


class StockAlreadyExistsError(Exception):
    pass


class StockNotFoundError(Exception):
    pass


class StockInUseError(Exception):
    pass



def _stock_item_out(stock: Stock, object_type: str | None) -> StockItemOut:
    return StockItemOut(
        id_stock=stock.id_stock,
        id_object=stock.id_object,
        title=stock.title,
        object_type=object_type,
        category=object_type,
        available_quantity=stock.available_quantity,
        limit_alert=stock.limit_alert,
    )


def _natural_item_out(item) -> StockNaturalDonItemOut:
    return StockNaturalDonItemOut.model_validate(item)


def create_stock(session: Session, payload: StockCreate) -> StockItemOut:
    object_type = stock_repo.get_object_type_for_update(session, payload.id_object)
    if object_type is None:
        raise StockObjectTypeNotFoundError("Type d'objet introuvable.")

    existing_stock = stock_repo.get_stock_by_object_type_id(session, payload.id_object)
    if existing_stock is not None:
        raise StockAlreadyExistsError("Un stock existe déjà pour ce type d'objet.")

    stock = Stock(
        id_object=object_type.id_object,
        title=payload.title,
        limit_alert=payload.limit_alert,
    )
    try:
        stock_repo.add_stock(session, stock)
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        constraint_name = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)
        if constraint_name == "uq_stocks_id_object" or "stocks.id_object" in str(exc.orig):
            raise StockAlreadyExistsError("Un stock existe déjà pour ce type d'objet.") from exc
        raise

    session.refresh(stock)
    return _stock_item_out(stock, object_type.name)


def get_stock_detail(session: Session, stock_id: UUID) -> StockItemOut:
    result = stock_repo.get_stock_by_id(session, stock_id)
    if result is None:
        raise StockNotFoundError(f"Stock {stock_id} introuvable.")
    stock, object_type = result
    return _stock_item_out(stock, object_type)


def update_stock(session: Session, stock_id: UUID, payload: StockUpdate) -> StockItemOut:
    stock = stock_repo.get_stock_for_update(session, stock_id)
    if stock is None:
        raise StockNotFoundError(f"Stock {stock_id} introuvable.")

    values = payload.model_dump(exclude_unset=True)
    if "id_object" in values and values["id_object"] is not None:
        object_type = stock_repo.get_object_type_for_update(session, values["id_object"])
        if object_type is None:
            raise StockObjectTypeNotFoundError("Type d'objet introuvable.")
        if values["id_object"] != stock.id_object:
            existing = stock_repo.get_stock_by_object_type_id(session, values["id_object"])
            if existing is not None:
                raise StockAlreadyExistsError("Un stock existe déjà pour ce type d'objet.")

    for field, value in values.items():
        setattr(stock, field, value)

    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        constraint_name = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)
        if constraint_name == "uq_stocks_id_object" or "stocks.id_object" in str(exc.orig):
            raise StockAlreadyExistsError("Un stock existe déjà pour ce type d'objet.") from exc
        raise

    session.refresh(stock)
    return get_stock_detail(session, stock_id)


def adjust_stock_quantity(
    session: Session, stock_id: UUID, payload: StockQuantityAdjustment
) -> StockItemOut:
    stock = stock_repo.get_stock_for_update(session, stock_id)
    if stock is None:
        raise StockNotFoundError(f"Stock {stock_id} introuvable.")
    if payload.quantity is None:
        raise ValueError("Une quantité est requise.")
    stock.available_quantity = payload.quantity
    session.commit()
    session.refresh(stock)
    return get_stock_detail(session, stock_id)


def delete_stock(session: Session, stock_id: UUID) -> None:
    stock = stock_repo.get_stock_for_update(session, stock_id)
    if stock is None:
        raise StockNotFoundError(f"Stock {stock_id} introuvable.")

    has_distribution = False
    if session.bind is not None and session.bind.dialect.has_table(
        session.connection(), "distribution_lines"
    ):
        has_distribution = session.execute(
            text(
                "SELECT EXISTS (SELECT 1 FROM distribution_lines WHERE id_stock = :stock_id)"
            ).bindparams(bindparam("stock_id", type_=Uuid(as_uuid=True))),
            {"stock_id": stock_id},
        ).scalar()
    if has_distribution:
        raise StockInUseError("Impossible de supprimer un stock associé à une distribution.")

    stock_repo.delete_stock(session, stock)
    session.commit()


def list_stock_items(
    session: Session,
    *,
    object_type_id: UUID | None = None,
    category: str | None = None,
    search: str | None = None,
) -> list[StockItemOut]:
    stocks = stock_repo.list_stock_items(
        session, object_type_id=object_type_id, category=category, search=search
    )
    return [
        StockItemOut(
            id_stock=stock.id_stock,
            id_object=stock.id_object,
            title=stock.title,
            object_type=object_type,
            category=object_type,
            available_quantity=stock.available_quantity,
            limit_alert=stock.limit_alert,
        )
        for stock, object_type in stocks
    ]


# ============================================================
# STK-07 : lister les NaturalDonItem rangés dans un stock
# ============================================================
def list_stock_natural_items(
    session: Session,
    stock_id: UUID,
    *,
    search: str | None = None,
) -> list[StockNaturalDonItemOut]:
    result = stock_repo.get_stock_by_id(session, stock_id)
    if result is None:
        raise StockNotFoundError(f"Stock {stock_id} introuvable.")
    items = stock_repo.list_natural_don_items_for_stock(session, stock_id, search=search)
    return [_natural_item_out(it) for it in items]
