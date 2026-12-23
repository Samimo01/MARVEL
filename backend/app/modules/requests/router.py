"""Routes REST du module requests."""

from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.modules.auth.models import User
from app.modules.requests import service
from app.modules.requests.schemas import (
    AssociationHelpRequestCreate,
    AssociationHelpRequestResponse,
    IndividualHelpRequestCreate,
    IndividualHelpRequestResponse,
    VolunteerRequestCreate,
    VolunteerRequestResponse,
)

router = APIRouter(prefix="/requests", tags=["Requests"])

DbSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.post(
    "/volunteer",
    response_model=VolunteerRequestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="REQ-01 Soumettre une demande de bénévolat",
)
def create_volunteer_request(
    payload: VolunteerRequestCreate,
    db: DbSession,
    user: CurrentUser,
):
    """Soumet une demande de bénévolat pour l'utilisateur authentifié."""
    return service.create_volunteer_request(
        db,
        user.id_user,
        payload.model_dump(),
    )


@router.post(
    "/help/individual",
    response_model=IndividualHelpRequestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="REQ-02 Soumettre une demande d'aide individuelle",
)
def create_individual_help_request(
    payload: IndividualHelpRequestCreate,
    db: DbSession,
    user: CurrentUser,
):
    """Soumet une demande d'aide individuelle pour l'utilisateur authentifié."""
    return service.create_individual_help_request(
        db,
        user.id_user,
        payload.model_dump(),
    )


@router.post(
    "/help/association",
    response_model=AssociationHelpRequestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="REQ-03 Soumettre une demande d'aide d'association",
)
def create_association_help_request(
    payload: AssociationHelpRequestCreate,
    db: DbSession,
    user: CurrentUser,
):
    """Soumet une demande d'aide d'association pour l'utilisateur authentifié."""
    return service.create_association_help_request(
        db,
        user.id_user,
        payload.model_dump(),
    )
