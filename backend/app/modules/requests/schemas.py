"""Schémas Pydantic du module requests."""

import json
from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _parse_skills(value):
    """Convertit TEXT → list[str]. Accepte JSON, CSV ou liste."""
    if value is None:
        return []
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        value = value.strip()
        if not value:
            return []
        try:
            parsed = json.loads(value)
            if isinstance(parsed, list):
                return [str(s) for s in parsed]
        except json.JSONDecodeError:
            pass
        # fallback CSV : "a, b, c"
        return [s.strip() for s in value.split(",") if s.strip()]
    return [str(value)]


def _serialize_skills(value):
    """Convertit list[str] → JSON string pour la colonne TEXT."""
    if value is None:
        return None
    if isinstance(value, str):
        return value
    return json.dumps(list(value), ensure_ascii=False)


class VolunteerRequestCreate(BaseModel):
    availability: str | None = None
    skills: list[str] = Field(default_factory=list)
    motivations: str | None = None


class VolunteerRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_volunt_req: UUID
    availability: str | None
    skills: list[str]
    motivations: str | None
    request_at: datetime
    status: str
    reply_at: datetime | None
    reason: str | None
    id_user_response: UUID | None
    id_user_request: UUID

    @field_validator("skills", mode="before")
    @classmethod
    def _parse_skills_from_text(cls, v):
        return _parse_skills(v)


class MyHelpRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_help_req: UUID
    nature_need: str | None
    address: str | None
    request_at: datetime
    status: str
    reply_at: datetime | None
    reason: str | None
    help_request_type: str | None
    denomination: str | None
    registration_number: str | None
    representative_name: str | None
    representative_role: str | None
    public_support: str | None
    number_of_people: int | None
    household_composition: str | None
    employment_status: str | None
    income: Decimal | None
    id_user_response: UUID | None
    id_user_request: UUID | None


class MyRequestsResponse(BaseModel):
    help_requests: list[MyHelpRequestResponse]
    volunteer_requests: list[VolunteerRequestResponse]


class ProcessingRequestListItem(BaseModel):
    request_type: str
    request: MyHelpRequestResponse | VolunteerRequestResponse


class ProcessingRequestListResponse(BaseModel):
    items: list[ProcessingRequestListItem]
    total: int
    page: int
    page_size: int


class SupportingDocumentSummary(BaseModel):
    id_supp_doc: UUID
    title: str | None

    model_config = ConfigDict(from_attributes=True)


class HelpRequestDetailResponse(BaseModel):
    request_type: Literal["help"]
    request: MyHelpRequestResponse
    documents: list[SupportingDocumentSummary]


class VolunteerRequestDetailResponse(BaseModel):
    request_type: Literal["volunteer"]
    request: VolunteerRequestResponse
    documents: list[SupportingDocumentSummary]


RequestDetailResponse = Annotated[
    HelpRequestDetailResponse | VolunteerRequestDetailResponse,
    Field(discriminator="request_type"),
]


class RequestComplement(BaseModel):
    model_config = ConfigDict(extra="forbid")

    availability: str | None = None
    skills: list[str] | None = None
    motivations: str | None = None
    nature_need: str | None = None
    address: str | None = None
    number_of_people: int | None = Field(default=None, ge=1)
    household_composition: str | None = None
    employment_status: str | None = None
    income: Decimal | None = Field(default=None, ge=0)
    denomination: str | None = None
    registration_number: str | None = None
    representative_name: str | None = None
    representative_role: str | None = None
    public_support: str | None = None

    @model_validator(mode="after")
    def require_at_least_one_field(self):
        if not self.model_fields_set:
            raise ValueError("Fournissez au moins un complément.")
        return self


class RequestReason(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: str = Field(min_length=1)

    @field_validator("reason")
    @classmethod
    def require_non_blank_reason(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Le motif est obligatoire.")
        return value


class IndividualHelpRequestCreate(BaseModel):
    nature_need: str | None = None
    address: str | None = None
    number_of_people: int | None = Field(default=None, ge=1)
    household_composition: str | None = None
    employment_status: str | None = None
    income: Decimal | None = Field(default=None, ge=0)


class IndividualHelpRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_help_req: UUID
    nature_need: str | None
    address: str | None
    request_at: datetime
    status: str
    help_request_type: str | None
    number_of_people: int | None
    household_composition: str | None
    employment_status: str | None
    income: Decimal | None
    id_user_request: UUID | None


class AssociationHelpRequestCreate(BaseModel):
    denomination: str | None = None
    registration_number: str | None = None
    representative_name: str | None = None
    representative_role: str | None = None
    public_support: str | None = None


class AssociationHelpRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_help_req: UUID
    request_at: datetime
    status: str
    help_request_type: str | None
    denomination: str | None
    registration_number: str | None
    representative_name: str | None
    representative_role: str | None
    public_support: str | None
    id_user_request: UUID | None


class SupportingDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_help_req: UUID
    id_supp_doc: UUID
    document_url: str
    title: str | None
