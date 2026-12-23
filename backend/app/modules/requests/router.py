"""Routes REST du module requests."""

from datetime import datetime
from typing import Annotated, Literal
from urllib.parse import quote
from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Query,
    Response,
    UploadFile,
    status,
)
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
    MyRequestsResponse,
    ProcessingRequestListResponse,
    RequestComplement,
    RequestDetailResponse,
    RequestReason,
    SupportingDocumentResponse,
    VolunteerRequestCreate,
    VolunteerRequestResponse,
)

router = APIRouter(prefix="/requests", tags=["Requests"])

DbSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
MAX_SUPPORTING_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024


@router.get(
    "",
    response_model=ProcessingRequestListResponse,
    summary="REQ-10 Lister les demandes à traiter",
)
def list_processing_requests(
    db: DbSession,
    user: CurrentUser,
    request_type: Annotated[
        Literal["individual", "association", "volunteer"] | None,
        Query(alias="type"),
    ] = None,
    request_status: Annotated[
        Literal["Submissive", "In_progress", "Incomplete", "Accept", "Refuse"] | None,
        Query(alias="status"),
    ] = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    requester_id: UUID | None = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
):
    """Liste les demandes paginées accessibles au personnel de collecte."""
    try:
        return service.list_processing_requests(
            db,
            user.id_user,
            request_type=request_type,
            request_status=request_status,
            date_from=date_from,
            date_to=date_to,
            requester_id=requester_id,
            page=page,
            page_size=page_size,
        )
    except service.RequestAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.InvalidRequestFiltersError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(exc)) from exc


@router.get(
    "/me",
    response_model=MyRequestsResponse,
    summary="REQ-07 Consulter mes demandes",
)
def get_my_requests(
    db: DbSession,
    user: CurrentUser,
):
    """Retourne les demandes d'aide et de bénévolat de l'utilisateur connecté."""
    return service.get_my_requests(db, user.id_user)


@router.get(
    "/{request_id}",
    response_model=RequestDetailResponse,
    summary="REQ-08 Consulter le détail d'une demande",
)
def get_request_detail(
    request_id: UUID,
    db: DbSession,
    user: CurrentUser,
):
    """Retourne une demande, sa décision et ses justificatifs éventuels."""
    try:
        return service.get_request_detail(db, request_id, user.id_user)
    except service.RequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.RequestAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc


@router.patch(
    "/{request_id}/review",
    response_model=RequestDetailResponse,
    summary="REQ-11 Prendre en charge une demande",
)
def review_request(
    request_id: UUID,
    db: DbSession,
    user: CurrentUser,
):
    """Prend en charge une demande soumise et l'affecte au membre du personnel."""
    try:
        return service.review_request(db, request_id, user.id_user)
    except service.RequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.RequestAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.RequestStatusConflictError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.post(
    "/{request_id}/approve",
    response_model=RequestDetailResponse,
    summary="REQ-12 Valider une demande",
)
def approve_request(
    request_id: UUID,
    db: DbSession,
    user: CurrentUser,
):
    """Valide une demande en cours et notifie son demandeur."""
    try:
        return service.approve_request(db, request_id, user.id_user)
    except service.RequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.RequestAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.RequestStatusConflictError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.post(
    "/{request_id}/reject",
    response_model=RequestDetailResponse,
    summary="REQ-13 Refuser une demande",
)
def reject_request(
    request_id: UUID,
    payload: RequestReason,
    db: DbSession,
    user: CurrentUser,
):
    """Refuse une demande en cours et notifie son demandeur du motif."""
    try:
        return service.reject_request(
            db,
            request_id,
            user.id_user,
            payload.reason,
        )
    except service.RequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.RequestAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.RequestStatusConflictError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.post(
    "/{request_id}/request-complement",
    response_model=RequestDetailResponse,
    summary="REQ-14 Demander un complément",
)
def request_request_complement(
    request_id: UUID,
    payload: RequestReason,
    db: DbSession,
    user: CurrentUser,
):
    """Demande un complément à l'utilisateur et enregistre le motif."""
    try:
        return service.request_complement(
            db,
            request_id,
            user.id_user,
            payload.reason,
        )
    except service.RequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.RequestAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.RequestStatusConflictError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.put(
    "/{request_id}/complement",
    response_model=RequestDetailResponse,
    summary="REQ-09 Fournir les compléments demandés",
)
def provide_request_complement(
    request_id: UUID,
    payload: RequestComplement,
    db: DbSession,
    user: CurrentUser,
):
    """Complète une demande appartenant à l'utilisateur et la resoumet."""
    try:
        return service.provide_request_complement(
            db,
            request_id,
            user.id_user,
            payload.model_dump(exclude_unset=True),
        )
    except service.RequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.RequestOwnershipError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.RequestStatusConflictError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc
    except service.InvalidRequestComplementError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(exc)) from exc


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


@router.post(
    "/{id_help_req}/documents",
    response_model=SupportingDocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="REQ-04 Téléverser un justificatif",
)
async def upload_help_request_document(
    id_help_req: UUID,
    db: DbSession,
    user: CurrentUser,
    file: Annotated[UploadFile, File(description="Justificatif au format PDF (5 Mio maximum)")],
):
    """Téléverse un justificatif PDF pour une demande appartenant à l'utilisateur."""
    filename = (file.filename or "").replace("\\", "/").rsplit("/", maxsplit=1)[-1].strip()
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Seuls les fichiers PDF sont autorisés.",
        )
    if file.content_type not in (None, "application/pdf", "application/octet-stream"):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Le type du fichier doit être PDF.",
        )

    file_bytes = await file.read(MAX_SUPPORTING_DOCUMENT_SIZE_BYTES + 1)
    if not file_bytes:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Le fichier est vide.",
        )
    if len(file_bytes) > MAX_SUPPORTING_DOCUMENT_SIZE_BYTES:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            "Le fichier ne doit pas dépasser 5 Mio.",
        )
    if b"%PDF-" not in file_bytes[:1024]:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Le contenu du fichier n'est pas un PDF valide.",
        )

    try:
        return service.upload_supporting_document(
            db,
            id_help_req,
            user.id_user,
            file_bytes,
            filename,
        )
    except service.HelpRequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.HelpRequestOwnershipError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.SupportingDocumentUploadError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    except service.SupportingDocumentSaveError as exc:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, str(exc)) from exc


@router.get(
    "/{id_help_req}/documents/{document_id}",
    response_class=Response,
    summary="REQ-05 Télécharger un justificatif",
    responses={
        status.HTTP_200_OK: {
            "content": {"application/pdf": {"schema": {"type": "string", "format": "binary"}}}
        }
    },
)
def download_help_request_document(
    id_help_req: UUID,
    document_id: UUID,
    db: DbSession,
    user: CurrentUser,
):
    """Télécharge un justificatif pour son propriétaire ou le personnel autorisé."""
    try:
        document, file_bytes = service.download_supporting_document(
            db,
            id_help_req,
            document_id,
            user.id_user,
        )
    except service.HelpRequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.SupportingDocumentNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.SupportingDocumentAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.SupportingDocumentDownloadError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc

    filename = quote(document.title or "justificatif.pdf", safe="")
    return Response(
        content=file_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{filename}",
            "Cache-Control": "private, no-store",
        },
    )


@router.delete(
    "/{id_help_req}/documents/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    summary="REQ-06 Supprimer un justificatif",
)
def delete_help_request_document(
    id_help_req: UUID,
    document_id: UUID,
    db: DbSession,
    user: CurrentUser,
):
    """Supprime un justificatif de sa demande si son statut le permet."""
    try:
        service.delete_supporting_document(
            db,
            id_help_req,
            document_id,
            user.id_user,
        )
    except service.HelpRequestNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.HelpRequestOwnershipError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    except service.SupportingDocumentNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.InvalidSupportingDocumentStatusError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc
    except service.SupportingDocumentDownloadError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    except service.SupportingDocumentDeleteError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    except service.SupportingDocumentDeleteSaveError as exc:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, str(exc)) from exc

    return Response(status_code=status.HTTP_204_NO_CONTENT)
