"""Schémas Pydantic du module beneficiaries."""

from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.modules.distributions.schemas import DistributionOut

BeneficiaryFileStatus = Literal["activated", "Suspended", "Closed"]


class BeneficiarySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_user: UUID
    firstname: str
    lastname: str
    nickname: str | None
    email: str
    tel: str | None


class HelpRequestSummary(BaseModel):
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


class BeneficiaryFileListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_ben_file: UUID
    status: BeneficiaryFileStatus
    created_at: datetime
    beneficiary: BeneficiarySummary
    origin_request: HelpRequestSummary


class BeneficiaryFileDetail(BeneficiaryFileListItem):
    distributions_received: list[DistributionOut]


class BeneficiaryFileListResponse(BaseModel):
    items: list[BeneficiaryFileListItem]
    total: int
    page: int
    page_size: int


class BeneficiaryFileStatusUpdate(BaseModel):
    status: Literal["activated", "Suspended"]


class BeneficiaryFileMeResponse(BeneficiaryFileDetail):
    """Dossier et historique du bénéficiaire connecté."""
