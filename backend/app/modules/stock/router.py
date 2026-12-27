"""Endpoints HTTP du module stock."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_administrator, require_stock_manager_or_admin
from app.database import get_db
from app.modules.auth.models import User
from app.modules.stock import service as stock_service
from app.modules.stock.schemas import (
    StockCreate,
    StockItemOut,
    StockNaturalDonItemOut,
    StockQuantityAdjustment,
    StockUpdate,
)
from app.modules.stock.service import (
    StockAlreadyExistsError,
    StockInUseError,
    StockNotFoundError,
    StockObjectTypeNotFoundError,
)

router = APIRouter(prefix="/stocks", tags=["stock"])

DbSession = Annotated[Session, Depends(get_db)]
StockStaff = Annotated[User, Depends(require_stock_manager_or_admin)]
AdminUser = Annotated[User, Depends(require_administrator)]


@router.get("", response_model=list[StockItemOut])
def stk01_list_stock_items(
    session: DbSession,
    user: StockStaff,
    object_type_id: Annotated[UUID | None, Query()] = None,
    category: Annotated[str | None, Query(min_length=1)] = None,
    search: Annotated[str | None, Query(min_length=1)] = None,
):
    """STK-01 : Liste les articles en stock avec filtres par type et recherche."""
    return stock_service.list_stock_items(
        session, object_type_id=object_type_id, category=category, search=search
    )


@router.post("", response_model=StockItemOut, status_code=status.HTTP_201_CREATED)
def stk02_create_stock(payload: StockCreate, session: DbSession, user: StockStaff):
    """STK-02 : Crée un stock pour un type d'objet."""
    try:
        return stock_service.create_stock(session, payload)
    except StockObjectTypeNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except StockAlreadyExistsError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.get("/{id_stock}", response_model=StockItemOut)
def stk03_get_stock_detail(id_stock: UUID, session: DbSession, user: StockStaff):
    """STK-03 : Retourne le détail d'un article en stock."""
    try:
        return stock_service.get_stock_detail(session, id_stock)
    except StockNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc


@router.put("/{id_stock}", response_model=StockItemOut)
def stk04_update_stock(
    id_stock: UUID, payload: StockUpdate, session: DbSession, user: StockStaff
):
    """STK-04 : Modifie un article en stock."""
    try:
        return stock_service.update_stock(session, id_stock, payload)
    except StockNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except StockObjectTypeNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except StockAlreadyExistsError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.patch("/{id_stock}/quantity", response_model=StockItemOut)
def stk05_adjust_stock_quantity(
    id_stock: UUID, payload: StockQuantityAdjustment, session: DbSession, user: StockStaff
):
    """STK-05 : Ajuste manuellement la quantité disponible."""
    try:
        return stock_service.adjust_stock_quantity(session, id_stock, payload)
    except StockNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc)) from exc


@router.delete("/{id_stock}", status_code=status.HTTP_204_NO_CONTENT)
def stk06_delete_stock(id_stock: UUID, session: DbSession, user: AdminUser):
    """STK-06 : Supprime un article sans distribution associée."""
    try:
        stock_service.delete_stock(session, id_stock)
    except StockNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except StockInUseError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.get("/{id_stock}/items", response_model=list[StockNaturalDonItemOut])
def stk07_list_stock_items(
    id_stock: UUID,
    session: DbSession,
    user: StockStaff,
    search: Annotated[str | None, Query(min_length=1)] = None,
):
    """STK-07 : Liste les NaturalDonItem rangés dans ce stock."""
    try:
        return stock_service.list_stock_natural_items(session, id_stock, search=search)
    except StockNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc