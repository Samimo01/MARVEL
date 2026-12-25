"""Routes API du module distributions."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.modules.auth.models import Role, RoleAssignment, User
from app.modules.distributions import service
from app.modules.distributions.schemas import (
    DistributionCreate,
    DistributionLineCreate,
    DistributionListItem,
    DistributionOut,
    DistributionUpdate,
)
from app.modules.distributions.service import DistributionError


router = APIRouter(prefix="/distributions", tags=["distributions"])


def _require_roles(*allowed_roles: str):
    """Vérifie que l'utilisateur possède au moins un rôle autorisé."""

    def dependency(
        current_user: User = Depends(get_current_user),
        session: Session = Depends(get_db),
    ) -> User:
        statement = (
            select(Role.role_name)
            .join(RoleAssignment, RoleAssignment.id_role == Role.id_role)
            .where(
                RoleAssignment.id_user == current_user.id_user,
                RoleAssignment.assignment_type == "assigned",
                Role.role_name.in_(allowed_roles),
            )
        )

        if session.scalar(statement) is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'avez pas la permission d'effectuer cette action.",
            )

        return current_user

    return dependency


distribution_staff = _require_roles(
    "Stock_Manager",
    "Collection_Manager",
    "Administrator",
)

stock_manager = _require_roles(
    "Stock_Manager",
    "Administrator",
)


def _handle_error(error: DistributionError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail=error.message,
    )


@router.post(
    "",
    response_model=DistributionOut,
    status_code=status.HTTP_201_CREATED,
)
def create_distribution(
    payload: DistributionCreate,
    session: Session = Depends(get_db),
    current_user: User = Depends(distribution_staff),
):
    try:
        return service.create_distribution(
            session,
            id_ben_file=payload.id_ben_file,
            distribution_date=payload.distribution_date,
            lines=payload.lines,
            created_by=current_user.id_user,
        )
    except DistributionError as exc:
        raise _handle_error(exc) from exc


@router.get(
    "",
    response_model=list[DistributionListItem],
)
def get_distributions(
    distribution_status: str | None = Query(
        None,
        alias="status",
    ),
    id_ben_file: UUID | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    session: Session = Depends(get_db),
    _: User = Depends(distribution_staff),
):
    try:
        return service.get_distributions(
            session,
            status=distribution_status,
            id_ben_file=id_ben_file,
            date_from=date_from,
            date_to=date_to,
        )
    except DistributionError as exc:
        raise _handle_error(exc) from exc


@router.get(
    "/{distribution_id}",
    response_model=DistributionOut,
)
def get_distribution(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    _: User = Depends(distribution_staff),
):
    try:
        return service.get_distribution(
            session,
            distribution_id,
        )
    except DistributionError as exc:
        raise _handle_error(exc) from exc


@router.put(
    "/{distribution_id}",
    response_model=DistributionOut,
)
def update_distribution(
    distribution_id: UUID,
    payload: DistributionUpdate,
    session: Session = Depends(get_db),
    _: User = Depends(stock_manager),
):
    try:
        changes = payload.model_dump(exclude_unset=True)

        if changes.get("lines") is not None:
            changes["lines"] = [
                DistributionLineCreate.model_validate(line)
                for line in changes["lines"]
            ]

        return service.update_distribution(
            session,
            distribution_id,
            changes=changes,
        )
    except DistributionError as exc:
        raise _handle_error(exc) from exc


@router.post(
    "/{distribution_id}/stock-out",
    response_model=DistributionOut,
)
def stock_out(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    _: User = Depends(stock_manager),
):
    try:
        return service.stock_out(
            session,
            distribution_id,
        )
    except DistributionError as exc:
        raise _handle_error(exc) from exc


@router.post(
    "/{distribution_id}/confirm-delivery",
    response_model=DistributionOut,
)
def confirm_delivery(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    _: User = Depends(stock_manager),
):
    try:
        return service.confirm_delivery(
            session,
            distribution_id,
        )
    except DistributionError as exc:
        raise _handle_error(exc) from exc


@router.post(
    "/{distribution_id}/cancel",
    response_model=DistributionOut,
)
def cancel_distribution(
    distribution_id: UUID,
    session: Session = Depends(get_db),
    _: User = Depends(stock_manager),
):
    try:
        return service.cancel_distribution(
            session,
            distribution_id,
        )
    except DistributionError as exc:
        raise _handle_error(exc) from exc