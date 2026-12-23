"""Accès à la base de données du module requests."""

from sqlalchemy.orm import Session

from app.modules.requests.models import HelpRequest, VolunteerRequest


def create_volunteer_request(
    db: Session,
    data: dict,
) -> VolunteerRequest:
    volunteer_request = VolunteerRequest(**data)
    db.add(volunteer_request)
    db.flush()
    db.refresh(volunteer_request)
    return volunteer_request


def create_individual_help_request(
    db: Session,
    data: dict,
) -> HelpRequest:
    help_request = HelpRequest(**data)
    db.add(help_request)
    db.flush()
    db.refresh(help_request)
    return help_request
