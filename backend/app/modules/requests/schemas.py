"""Schémas Pydantic du module requests."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class VolunteerRequestCreate(BaseModel):
    availability: str | None = None
    skills: str | None = None
    motivations: str | None = None


class VolunteerRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_volunt_req: UUID
    availability: str | None
    skills: str | None
    motivations: str | None
    request_at: datetime
    status: str
    reply_at: datetime | None
    reason: str | None
    id_user_response: UUID | None
    id_user_request: UUID
