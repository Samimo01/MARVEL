"""Logique métier du module stock."""

from uuid import UUID

from sqlalchemy.orm import Session

from app.modules.stock import repository as stock_repo
from app.modules.stock.schemas import StockItemOut


def list_stock_items(
    session: Session,
    *,
    object_type_id: UUID | None = None,
    category: str | None = None,
    search: str | None = None,
) -> list[StockItemOut]:
    stocks = stock_repo.list_stock_items(
        session,
        object_type_id=object_type_id,
        category=category,
        search=search,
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
