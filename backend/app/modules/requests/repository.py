"""Accès à la base de données du module requests."""

from sqlalchemy.orm import Session

from app.modules.requests.models import VolunteerRequest


def create_volunteer_request(
    db: Session,
    data: dict,
) -> VolunteerRequest:
    volunteer_request = VolunteerRequest(**data)
    db.add(volunteer_request)
    db.flush()
    db.refresh(volunteer_request)
    return volunteer_request
