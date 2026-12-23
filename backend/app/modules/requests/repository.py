"""Accès à la base de données du module requests."""

from uuid import UUID

from sqlalchemy.orm import Session

from app.modules.requests.models import HelpRequest, SupportingDocument, VolunteerRequest


def create_volunteer_request(
    db: Session,
    data: dict,
) -> VolunteerRequest:
    volunteer_request = VolunteerRequest(**data)
    db.add(volunteer_request)
    db.flush()
    db.refresh(volunteer_request)
    return volunteer_request


def create_help_request(
    db: Session,
    data: dict,
) -> HelpRequest:
    help_request = HelpRequest(**data)
    db.add(help_request)
    db.flush()
    db.refresh(help_request)
    return help_request


def get_help_request(
    db: Session,
    help_request_id: UUID,
) -> HelpRequest | None:
    return db.get(HelpRequest, help_request_id)


def create_supporting_document(
    db: Session,
    data: dict,
) -> SupportingDocument:
    document = SupportingDocument(**data)
    db.add(document)
    db.flush()
    return document


def get_supporting_document(
    db: Session,
    help_request_id: UUID,
    document_id: UUID,
) -> SupportingDocument | None:
    return db.get(SupportingDocument, (help_request_id, document_id))


def delete_supporting_document(
    db: Session,
    document: SupportingDocument,
) -> None:
    db.delete(document)
    db.flush()
