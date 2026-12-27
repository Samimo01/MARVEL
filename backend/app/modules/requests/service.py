"""Logique métier du module requests."""

import json
from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.supabase_client import SUPPORTING_DOCUMENTS_BUCKET, supabase_admin
from app.modules.auth import repository as auth_repo
from app.modules.requests import repository as repo
from app.modules.requests.models import HelpRequest, SupportingDocument, VolunteerRequest


class HelpRequestNotFoundError(Exception):
    pass


class HelpRequestOwnershipError(Exception):
    pass


class SupportingDocumentUploadError(Exception):
    pass


class SupportingDocumentSaveError(Exception):
    pass


class SupportingDocumentNotFoundError(Exception):
    pass


class SupportingDocumentAccessError(Exception):
    pass


class SupportingDocumentDownloadError(Exception):
    pass


class InvalidSupportingDocumentStatusError(Exception):
    pass


class SupportingDocumentDeleteError(Exception):
    pass


class SupportingDocumentDeleteSaveError(Exception):
    pass


class RequestNotFoundError(Exception):
    pass


class RequestAccessError(Exception):
    pass


class RequestOwnershipError(Exception):
    pass


class RequestStatusConflictError(Exception):
    pass


class InvalidRequestComplementError(Exception):
    pass


class InvalidRequestFiltersError(Exception):
    pass


def _has_request_staff_access(db: Session, user_id: UUID) -> bool:
    for role_name in ("Collection_Manager", "Administrator"):
        assignment = auth_repo.get_latest_role_assignment(db, user_id, role_name)
        if assignment is not None and assignment.assignment_type == "assigned":
            return True
    return False


def list_processing_requests(
    db: Session,
    user_id: UUID,
    *,
    request_type: str | None,
    request_status: str | None,
    date_from: datetime | None,
    date_to: datetime | None,
    requester_id: UUID | None,
    page: int,
    page_size: int,
) -> dict:
    if not _has_request_staff_access(db, user_id):
        raise RequestAccessError("Réservé au Responsable collecte ou à l'Administrateur.")
    if date_from is not None and date_to is not None and date_from > date_to:
        raise InvalidRequestFiltersError(
            "La date de début doit précéder ou être égale à la date de fin."
        )

    items, total = repo.list_processing_requests(
        db,
        request_type=request_type,
        request_status=request_status,
        date_from=date_from,
        date_to=date_to,
        requester_id=requester_id,
        limit=page_size,
        offset=(page - 1) * page_size,
    )
    return {
        "items": [
            {"request_type": request_type, "request": request} for request_type, request in items
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def create_volunteer_request(
    db: Session,
    user_id: UUID,
    data: dict,
) -> VolunteerRequest:
    # ⬇️ Sérialiser skills (liste → JSON string) pour la colonne TEXT
    if "skills" in data and data["skills"] is not None:
        data = {**data, "skills": json.dumps(data["skills"], ensure_ascii=False)}
    volunteer_request = repo.create_volunteer_request(
        db,
        {
            **data,
            "id_user_request": user_id,
            "status": "Submissive",
        },
    )
    db.commit()
    db.refresh(volunteer_request)
    return volunteer_request


def _create_help_request(
    db: Session,
    user_id: UUID,
    data: dict,
    request_type: str,
) -> HelpRequest:
    help_request = repo.create_help_request(
        db,
        {
            **data,
            "help_request_type": request_type,
            "id_user_request": user_id,
            "status": "Submissive",
        },
    )
    db.commit()
    db.refresh(help_request)
    return help_request


def create_individual_help_request(
    db: Session,
    user_id: UUID,
    data: dict,
) -> HelpRequest:
    return _create_help_request(db, user_id, data, "individual")


def create_association_help_request(
    db: Session,
    user_id: UUID,
    data: dict,
) -> HelpRequest:
    return _create_help_request(db, user_id, data, "association")


def get_my_requests(db: Session, user_id: UUID) -> dict:
    return {
        "help_requests": repo.list_user_help_requests(db, user_id),
        "volunteer_requests": repo.list_user_volunteer_requests(db, user_id),
    }


def get_request_detail(
    db: Session,
    request_id: UUID,
    user_id: UUID,
) -> dict:
    help_request = repo.get_help_request(db, request_id)
    if help_request is not None:
        if help_request.id_user_request != user_id and not _has_request_staff_access(db, user_id):
            raise RequestAccessError("Vous n'êtes pas autorisé à consulter cette demande.")
        return {
            "request_type": "help",
            "request": help_request,
            "documents": repo.list_supporting_documents(db, request_id),
        }

    volunteer_request = repo.get_volunteer_request(db, request_id)
    if volunteer_request is None:
        raise RequestNotFoundError("Demande introuvable.")
    if volunteer_request.id_user_request != user_id and not _has_request_staff_access(db, user_id):
        raise RequestAccessError("Vous n'êtes pas autorisé à consulter cette demande.")

    return {
        "request_type": "volunteer",
        "request": volunteer_request,
        "documents": [],
    }


def review_request(
    db: Session,
    request_id: UUID,
    user_id: UUID,
) -> dict:
    if not _has_request_staff_access(db, user_id):
        raise RequestAccessError("Réservé au Responsable collecte ou à l'Administrateur.")

    request = repo.get_processing_request_for_update(db, request_id)
    if request is None:
        raise RequestNotFoundError("Demande introuvable.")
    if request.status != "Submissive":
        raise RequestStatusConflictError("Seule une demande soumise peut être prise en charge.")

    try:
        repo.update_request_fields(
            db,
            request,
            {
                "status": "In_progress",
                "id_user_response": user_id,
            },
        )
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    return get_request_detail(db, request_id, user_id)


def _process_request_decision(
    db: Session,
    request_id: UUID,
    user_id: UUID,
    *,
    status: str,
    reason: str | None,
) -> dict:
    if not _has_request_staff_access(db, user_id):
        raise RequestAccessError("Réservé au Responsable collecte ou à l'Administrateur.")

    request = repo.get_processing_request_for_update(db, request_id)
    if request is None:
        raise RequestNotFoundError("Demande introuvable.")
    if request.status != "In_progress":
        raise RequestStatusConflictError("Seule une demande en cours peut recevoir cette décision.")
    if request.id_user_request is None:
        raise RequestStatusConflictError("La demande ne possède pas de demandeur à notifier.")

    now = datetime.now(UTC)
    is_volunteer_request = isinstance(request, VolunteerRequest)
    request_subject = "de bénévolat" if is_volunteer_request else "d'aide"
    if status == "Accept":
        notification_title = "Demande acceptée"
        notification_message = f"Votre demande {request_subject} a été acceptée."
    elif status == "Refuse":
        notification_title = "Demande refusée"
        notification_message = f"Votre demande {request_subject} a été refusée. Motif : {reason}"
    else:
        notification_title = "Complément demandé"
        notification_message = (
            f"Un complément est demandé pour votre demande {request_subject}. Motif : {reason}"
        )

    try:
        if status == "Accept":
            if isinstance(request, HelpRequest):
                repo.create_beneficiary_file(db, request.id_help_req)
            else:
                repo.ensure_beneficiary_role(db, request.id_user_request)

        repo.update_request_fields(
            db,
            request,
            {
                "status": status,
                "reason": reason,
                "reply_at": now,
                "id_user_response": user_id,
            },
        )
        repo.create_notification(
            db,
            {
                "title": notification_title,
                "message": notification_message,
                "sent_at": now,
                "entity_type": "request",
                "entity_id": request_id,
                "id_user": request.id_user_request,
            },
        )
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    return get_request_detail(db, request_id, user_id)


def approve_request(db: Session, request_id: UUID, user_id: UUID) -> dict:
    return _process_request_decision(
        db,
        request_id,
        user_id,
        status="Accept",
        reason=None,
    )


def reject_request(
    db: Session,
    request_id: UUID,
    user_id: UUID,
    reason: str,
) -> dict:
    return _process_request_decision(
        db,
        request_id,
        user_id,
        status="Refuse",
        reason=reason,
    )


def request_complement(
    db: Session,
    request_id: UUID,
    user_id: UUID,
    reason: str,
) -> dict:
    return _process_request_decision(
        db,
        request_id,
        user_id,
        status="Incomplete",
        reason=reason,
    )


def provide_request_complement(
    db: Session,
    request_id: UUID,
    user_id: UUID,
    data: dict,
) -> dict:
    help_request = repo.get_help_request(db, request_id)
    request = help_request or repo.get_volunteer_request(db, request_id)
    if request is None:
        raise RequestNotFoundError("Demande introuvable.")
    if request.id_user_request != user_id:
        raise RequestOwnershipError("Vous n'êtes pas propriétaire de cette demande.")
    if request.status != "Incomplete":
        raise RequestStatusConflictError(
            "Seule une demande incomplète peut recevoir des compléments."
        )

    if isinstance(request, VolunteerRequest):
        # ⬇️ Sérialiser skills si présent
        if "skills" in data and data["skills"] is not None:
            data = {**data, "skills": json.dumps(data["skills"], ensure_ascii=False)}
        allowed_fields = {"availability", "skills", "motivations"}
    elif isinstance(request, HelpRequest):
        help_request_type = (request.help_request_type or "").lower()
        if help_request_type == "individual":
            allowed_fields = {
                "nature_need",
                "address",
                "number_of_people",
                "household_composition",
                "employment_status",
                "income",
            }
        elif help_request_type == "association":
            allowed_fields = {
                "nature_need",
                "address",
                "denomination",
                "registration_number",
                "representative_name",
                "representative_role",
                "public_support",
            }
        else:
            raise InvalidRequestComplementError(
                "Le type de cette demande ne permet pas de déterminer les champs à compléter."
            )
    else:
        raise InvalidRequestComplementError("Type de demande non pris en charge.")

    unexpected_fields = data.keys() - allowed_fields
    if unexpected_fields:
        raise InvalidRequestComplementError(
            "Les compléments fournis ne correspondent pas au type de cette demande."
        )
    if not data:
        raise InvalidRequestComplementError("Fournissez au moins un complément.")

    try:
        repo.update_request_fields(
            db,
            request,
            {
                **data,
                "status": "Submissive",
            },
        )
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    return get_request_detail(db, request_id, user_id)


def upload_supporting_document(
    db: Session,
    help_request_id: UUID,
    user_id: UUID,
    file_bytes: bytes,
    title: str,
) -> SupportingDocument:
    help_request = repo.get_help_request(db, help_request_id)
    if help_request is None:
        raise HelpRequestNotFoundError("Demande d'aide introuvable.")
    if help_request.id_user_request != user_id:
        raise HelpRequestOwnershipError("Vous n'êtes pas propriétaire de cette demande.")

    storage_path = f"{help_request_id}/{uuid4()}.pdf"
    storage = supabase_admin.storage.from_(SUPPORTING_DOCUMENTS_BUCKET)

    try:
        storage.upload(
            path=storage_path,
            file=file_bytes,
            file_options={
                "content-type": "application/pdf",
                "upsert": "false",
            },
        )
    except Exception as exc:
        raise SupportingDocumentUploadError("Échec du téléversement du justificatif.") from exc

    try:
        document = repo.create_supporting_document(
            db,
            {
                "id_help_req": help_request_id,
                "document_url": storage_path,
                "title": title,
            },
        )
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        try:
            storage.remove([storage_path])
        except Exception as cleanup_exc:
            raise SupportingDocumentSaveError(
                "L'enregistrement a échoué et le fichier téléversé n'a pas pu être supprimé."
            ) from cleanup_exc
        raise SupportingDocumentSaveError(
            "L'enregistrement du justificatif a échoué ; le fichier téléversé a été supprimé."
        ) from exc

    return document


def download_supporting_document(
    db: Session,
    help_request_id: UUID,
    document_id: UUID,
    user_id: UUID,
) -> tuple[SupportingDocument, bytes]:
    help_request = repo.get_help_request(db, help_request_id)
    if help_request is None:
        raise HelpRequestNotFoundError("Demande d'aide introuvable.")

    if help_request.id_user_request != user_id and not _has_request_staff_access(db, user_id):
        raise SupportingDocumentAccessError("Vous n'êtes pas autorisé à consulter ce justificatif.")

    document = repo.get_supporting_document(db, help_request_id, document_id)
    if document is None:
        raise SupportingDocumentNotFoundError("Justificatif introuvable.")

    try:
        file_bytes = supabase_admin.storage.from_(SUPPORTING_DOCUMENTS_BUCKET).download(
            document.document_url
        )
    except Exception as exc:
        raise SupportingDocumentDownloadError(
            "Échec du téléchargement du justificatif depuis le stockage."
        ) from exc

    return document, bytes(file_bytes)


def delete_supporting_document(
    db: Session,
    help_request_id: UUID,
    document_id: UUID,
    user_id: UUID,
) -> None:
    help_request = repo.get_help_request(db, help_request_id)
    if help_request is None:
        raise HelpRequestNotFoundError("Demande d'aide introuvable.")
    if help_request.id_user_request != user_id:
        raise HelpRequestOwnershipError("Vous n'êtes pas propriétaire de cette demande.")

    document = repo.get_supporting_document(db, help_request_id, document_id)
    if document is None:
        raise SupportingDocumentNotFoundError("Justificatif introuvable.")
    if help_request.status not in ("Submissive", "Incomplete"):
        raise InvalidSupportingDocumentStatusError(
            "Un justificatif ne peut être supprimé que si la demande est soumise ou incomplète."
        )

    storage_path = document.document_url
    storage = supabase_admin.storage.from_(SUPPORTING_DOCUMENTS_BUCKET)
    try:
        file_bytes = bytes(storage.download(storage_path))
    except Exception as exc:
        raise SupportingDocumentDownloadError(
            "Impossible de récupérer le justificatif avant sa suppression."
        ) from exc

    try:
        storage.remove([storage_path])
    except Exception as exc:
        raise SupportingDocumentDeleteError(
            "Échec de la suppression du justificatif dans le stockage."
        ) from exc

    try:
        repo.delete_supporting_document(db, document)
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        try:
            storage.upload(
                path=storage_path,
                file=file_bytes,
                file_options={
                    "content-type": "application/pdf",
                    "upsert": "true",
                },
            )
        except Exception as restore_exc:
            raise SupportingDocumentDeleteSaveError(
                "La suppression en base a échoué et le fichier n'a pas pu être restauré."
            ) from restore_exc
        raise SupportingDocumentDeleteSaveError(
            "La suppression en base a échoué ; le fichier a été restauré."
        ) from exc
