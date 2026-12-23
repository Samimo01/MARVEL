"""Logique métier du module requests."""

from uuid import UUID, uuid4

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.supabase_client import SUPPORTING_DOCUMENTS_BUCKET, supabase_admin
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


def create_volunteer_request(
    db: Session,
    user_id: UUID,
    data: dict,
) -> VolunteerRequest:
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
        raise SupportingDocumentUploadError(
            "Échec du téléversement du justificatif."
        ) from exc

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
