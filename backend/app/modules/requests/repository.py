"""Accès à la base de données du module requests."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import func, select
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


def list_processing_requests(
    db: Session,
    *,
    request_type: str | None,
    request_status: str | None,
    date_from: datetime | None,
    date_to: datetime | None,
    requester_id: UUID | None,
    limit: int,
    offset: int,
) -> tuple[list[tuple[str, HelpRequest | VolunteerRequest]], int]:
    rows: list[tuple[str, HelpRequest | VolunteerRequest]] = []
    total = 0
    fetch_limit = limit + offset

    if request_type != "volunteer":
        help_filters = []
        if request_type is not None:
            help_filters.append(HelpRequest.help_request_type == request_type)
        if request_status is not None:
            help_filters.append(HelpRequest.status == request_status)
        if date_from is not None:
            help_filters.append(HelpRequest.request_at >= date_from)
        if date_to is not None:
            help_filters.append(HelpRequest.request_at <= date_to)
        if requester_id is not None:
            help_filters.append(HelpRequest.id_user_request == requester_id)

        total += db.scalar(
            select(func.count()).select_from(HelpRequest).where(*help_filters)
        ) or 0
        help_requests = db.scalars(
            select(HelpRequest)
            .where(*help_filters)
            .order_by(HelpRequest.request_at.desc(), HelpRequest.id_help_req.desc())
            .limit(fetch_limit)
        ).all()
        rows.extend(
            (
                (request.help_request_type or "help").lower(),
                request,
            )
            for request in help_requests
        )

    if request_type in (None, "volunteer"):
        volunteer_filters = []
        if request_status is not None:
            volunteer_filters.append(VolunteerRequest.status == request_status)
        if date_from is not None:
            volunteer_filters.append(VolunteerRequest.request_at >= date_from)
        if date_to is not None:
            volunteer_filters.append(VolunteerRequest.request_at <= date_to)
        if requester_id is not None:
            volunteer_filters.append(VolunteerRequest.id_user_request == requester_id)

        total += db.scalar(
            select(func.count()).select_from(VolunteerRequest).where(*volunteer_filters)
        ) or 0
        volunteer_requests = db.scalars(
            select(VolunteerRequest)
            .where(*volunteer_filters)
            .order_by(
                VolunteerRequest.request_at.desc(),
                VolunteerRequest.id_volunt_req.desc(),
            )
            .limit(fetch_limit)
        ).all()
        rows.extend(("volunteer", request) for request in volunteer_requests)

    rows.sort(
        key=lambda item: (
            item[1].request_at,
            str(
                item[1].id_help_req
                if isinstance(item[1], HelpRequest)
                else item[1].id_volunt_req
            ),
            item[0],
        ),
        reverse=True,
    )
    return rows[offset : offset + limit], total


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
