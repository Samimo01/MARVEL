"""Logique métier du module requests."""

from uuid import UUID

from sqlalchemy.orm import Session

from app.modules.requests import repository as repo
from app.modules.requests.models import HelpRequest, VolunteerRequest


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
