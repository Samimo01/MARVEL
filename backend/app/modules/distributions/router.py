"""Routes API du module distributions."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import (
    require_natural_donation_staff,
    require_stock_manager_or_admin,
)
from app.database import get_db
from app.modules.auth.models import User
from app.modules.distributions import service
from app.modules.distributions.schemas import (
    DistributionCreate,
    DistributionListItem,
    DistributionOut,
    DistributionUpdate,
)

router = APIRouter(
    prefix="/distributions",
    tags=["distributions"],
)

DistributionStatus = Literal[
    "Planned",
    "Exited",
    "Delivered_confirmed",
    "Canceled",
]


def _handle_error(exc: Exception) -> None:
    if isinstance(exc, service.DistributionNotFoundError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    if isinstance(exc, service.DistributionConflictError):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    if isinstance(exc, service.DistributionValidationError):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    raise exc


# DIS-01 : créer une distribution.
@router.post(
    "",
    summary="Dis01 Create Distribution",
    response_model=DistributionOut,
    status_code=status.HTTP_201_CREATED,
)
def create_distribution(
    payload: DistributionCreate,
    session: Session = Depends(get_db),
    user: User = Depends(require_natural_donation_staff),
):
    try:
        return service.create_distribution(
            session,
            payload,
            user.id_user,
        )
    except (
        service.DistributionNotFoundError,
        service.DistributionConflictError,
        service.DistributionValidationError,
    ) as exc:
        _handle_error(exc)


# DIS-02 : lister les distributions.
@router.get(
    "",
    summary="Dis02 List Distributions",
    response_model=list[DistributionListItem],
)
def list_distributions(
    distribution_status: DistributionStatus | None = Query(
        default=None,
        alias="status",
    ),
    id_ben_file: UUID | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    session: Session = Depends(get_db),
    user: User = Depends(require_natural_donation_staff),
):
    try:
        return service.get_distributions(
            session,
            status=distribution_status,
            id_ben_file=id_ben_file,
            date_from=date_from,
            date_to=date_to,
        )
    except service.DistributionValidationError as exc:
        _handle_error(exc)


# DIS-03 : consulter une distribution.
@router.get(
    "/{distribution_id}",
    summary="Dis03 Get Distribution",
    response_model=DistributionOut,
)
def get_distribution(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    user: User = Depends(require_natural_donation_staff),
):
    try:
        return service.get_distribution(
            session,
            distribution_id,
        )
    except service.DistributionNotFoundError as exc:
        _handle_error(exc)


# DIS-04 : modifier une distribution planifiée.
@router.put(
    "/{distribution_id}",
    summary="Dis04 Update Distribution",
    response_model=DistributionOut,
)
def update_distribution(
    distribution_id: UUID,
    payload: DistributionUpdate,
    session: Session = Depends(get_db),
    user: User = Depends(require_stock_manager_or_admin),
):
    try:
        return service.update_distribution(
            session,
            distribution_id,
            payload,
        )
    except (
        service.DistributionNotFoundError,
        service.DistributionConflictError,
        service.DistributionValidationError,
    ) as exc:
        _handle_error(exc)


# DIS-05 : effectuer la sortie du stock.
@router.post(
    "/{distribution_id}/stock-out",
    summary="Dis05 Distribution Stock Out",
    response_model=DistributionOut,
)
def distribution_stock_out(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    user: User = Depends(require_stock_manager_or_admin),
):
    try:
        return service.stock_out(
            session,
            distribution_id,
        )
    except (
        service.DistributionNotFoundError,
        service.DistributionConflictError,
    ) as exc:
        _handle_error(exc)


# DIS-06 : confirmer la remise au bénéficiaire.
@router.post(
    "/{distribution_id}/confirm-delivery",
    summary="Dis06 Distribution Confirm Delivery",
    response_model=DistributionOut,
)
def distribution_confirm_delivery(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    user: User = Depends(require_stock_manager_or_admin),
):
    try:
        return service.confirm_delivery(
            session,
            distribution_id,
        )
    except (
        service.DistributionNotFoundError,
        service.DistributionConflictError,
    ) as exc:
        _handle_error(exc)


# DIS-07 : annuler une distribution.
@router.post(
    "/{distribution_id}/cancel",
    summary="Dis07 Distribution Cancel",
    response_model=DistributionOut,
)
def distribution_cancel(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    user: User = Depends(require_stock_manager_or_admin),
):
    try:
        return service.cancel_distribution(
            session,
            distribution_id,
        )
    except (
        service.DistributionNotFoundError,
        service.DistributionConflictError,
    ) as exc:
        _handle_error(exc)
