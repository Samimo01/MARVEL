"""Accès à la base de données du module requests."""

from uuid import UUID

from sqlalchemy import select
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


def list_user_help_requests(
    db: Session,
    user_id: UUID,
) -> list[HelpRequest]:
    statement = (
        select(HelpRequest)
        .where(HelpRequest.id_user_request == user_id)
        .order_by(HelpRequest.request_at.desc())
    )
    return list(db.scalars(statement).all())


def list_user_volunteer_requests(
    db: Session,
    user_id: UUID,
) -> list[VolunteerRequest]:
    statement = (
        select(VolunteerRequest)
        .where(VolunteerRequest.id_user_request == user_id)
        .order_by(VolunteerRequest.request_at.desc())
    )
    return list(db.scalars(statement).all())


def get_volunteer_request(
    db: Session,
    volunteer_request_id: UUID,
) -> VolunteerRequest | None:
    return db.get(VolunteerRequest, volunteer_request_id)


def list_supporting_documents(
    db: Session,
    help_request_id: UUID,
) -> list[SupportingDocument]:
    statement = (
        select(SupportingDocument)
        .where(SupportingDocument.id_help_req == help_request_id)
        .order_by(SupportingDocument.id_supp_doc)
    )
    return list(db.scalars(statement).all())


def update_request_fields(
    db: Session,
    request: HelpRequest | VolunteerRequest,
    data: dict,
) -> None:
    for key, value in data.items():
        setattr(request, key, value)
    db.flush()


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
