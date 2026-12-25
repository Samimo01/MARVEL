"""Routes API du module beneficiaries."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import (
    get_current_user,
    require_beneficiary_file_manager,
    require_beneficiary_file_staff,
)
from app.database import get_db
from app.modules.auth.models import User
from app.modules.beneficiaries import service
from app.modules.beneficiaries.schemas import (
    BeneficiaryFileDetail,
    BeneficiaryFileListResponse,
    BeneficiaryFileMeResponse,
    BeneficiaryFileStatusUpdate,
)
from app.modules.distributions.schemas import DistributionOut

router = APIRouter(
    prefix="/beneficiary-files",
    tags=["beneficiary-files"],
)

DbSession = Annotated[Session, Depends(get_db)]

BeneficiaryFileStaff = Annotated[
    User,
    Depends(require_beneficiary_file_staff),
]

BeneficiaryFileManager = Annotated[
    User,
    Depends(require_beneficiary_file_manager),
]

AuthenticatedUser = Annotated[
    User,
    Depends(get_current_user),
]


def _handle_error(exc: Exception) -> None:
    if isinstance(exc, service.BeneficiaryFileNotFoundError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    if isinstance(exc, service.BeneficiaryFileConflictError):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    if isinstance(exc, service.BeneficiaryFileValidationError):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    raise exc


# BEN-03 : consulter son propre dossier.
# Cette route doit être déclarée avant /{beneficiary_file_id}.
@router.get(
    "/me",
    summary="BEN-03 Get My Beneficiary File",
    response_model=BeneficiaryFileMeResponse,
)
def get_my_beneficiary_file(
    session: DbSession,
    user: AuthenticatedUser,
):
    try:
        return service.get_my_beneficiary_file(
            session,
            user.id_user,
        )
    except service.BeneficiaryFileNotFoundError as exc:
        _handle_error(exc)


# BEN-01 : liste paginée des dossiers.
@router.get(
    "",
    summary="BEN-01 List Beneficiary Files",
    response_model=BeneficiaryFileListResponse,
)
def list_beneficiary_files(
    session: DbSession,
    user: BeneficiaryFileStaff,
    beneficiary_status: Annotated[
        str | None,
        Query(alias="status"),
    ] = None,
    search: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    try:
        return service.get_beneficiary_files(
            session,
            status=beneficiary_status,
            search=search,
            page=page,
            page_size=page_size,
        )
    except service.BeneficiaryFileValidationError as exc:
        _handle_error(exc)


# BEN-04 : suspendre ou réactiver un dossier.
@router.patch(
    "/{beneficiary_file_id}/status",
    summary="BEN-04 Update Beneficiary File Status",
    response_model=BeneficiaryFileDetail,
)
def update_beneficiary_file_status(
    beneficiary_file_id: UUID,
    payload: BeneficiaryFileStatusUpdate,
    session: DbSession,
    user: BeneficiaryFileManager,
):
    try:
        service.update_beneficiary_file_status(
            session,
            beneficiary_file_id,
            payload.status,
        )
        return service.get_beneficiary_file_detail(
            session,
            beneficiary_file_id,
        )
    except (
        service.BeneficiaryFileNotFoundError,
        service.BeneficiaryFileConflictError,
        service.BeneficiaryFileValidationError,
    ) as exc:
        _handle_error(exc)


# BEN-05 : clôturer définitivement un dossier.
@router.post(
    "/{beneficiary_file_id}/close",
    summary="BEN-05 Close Beneficiary File",
    response_model=BeneficiaryFileDetail,
)
def close_beneficiary_file(
    beneficiary_file_id: UUID,
    session: DbSession,
    user: BeneficiaryFileManager,
):
    try:
        service.close_beneficiary_file(
            session,
            beneficiary_file_id,
        )
        return service.get_beneficiary_file_detail(
            session,
            beneficiary_file_id,
        )
    except (
        service.BeneficiaryFileNotFoundError,
        service.BeneficiaryFileConflictError,
    ) as exc:
        _handle_error(exc)


# BEN-06 : historique des distributions d'un dossier.
@router.get(
    "/{beneficiary_file_id}/distributions",
    summary="BEN-06 Get Beneficiary Distributions",
    response_model=list[DistributionOut],
)
def get_beneficiary_distributions(
    beneficiary_file_id: UUID,
    session: DbSession,
    user: BeneficiaryFileStaff,
):
    try:
        return service.get_beneficiary_distributions(
            session,
            beneficiary_file_id,
        )
    except service.BeneficiaryFileNotFoundError as exc:
        _handle_error(exc)


# BEN-02 : consulter le détail d'un dossier.
@router.get(
    "/{beneficiary_file_id}",
    summary="BEN-02 Get Beneficiary File",
    response_model=BeneficiaryFileDetail,
)
def get_beneficiary_file_detail(
    beneficiary_file_id: UUID,
    session: DbSession,
    user: BeneficiaryFileStaff,
):
    try:
        return service.get_beneficiary_file_detail(
            session,
            beneficiary_file_id,
        )
    except service.BeneficiaryFileNotFoundError as exc:
        _handle_error(exc)
