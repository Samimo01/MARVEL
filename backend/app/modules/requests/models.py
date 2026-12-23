"""Modèles SQLAlchemy du module requests."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Uuid,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ENUM
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

request_status_type = ENUM(
    "Submissive",
    "In_progress",
    "Incomplete",
    "Accept",
    "Refuse",
    name="request_status",
    create_type=False,
)

beneficiary_case_status_type = ENUM(
    "activated",
    "Suspended",
    "Closed",
    name="case_status",
    create_type=False,
)


class BeneficiaryFile(Base):
    __tablename__ = "beneficiary_files"

    id_ben_file: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
        server_default=text("gen_random_uuid()"),
    )
    status: Mapped[str] = mapped_column(
        beneficiary_case_status_type,
        nullable=False,
        default="activated",
        server_default=text("'activated'::case_status"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    id_help_req: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("help_requests.id_help_req", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )


class Notification(Base):
    __tablename__ = "notifications"

    id_notif: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
        server_default=text("gen_random_uuid()"),
    )
    title: Mapped[str | None] = mapped_column(String)
    message: Mapped[str] = mapped_column(String, nullable=False)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    entity_type: Mapped[str | None] = mapped_column(String)
    entity_id: Mapped[UUID | None] = mapped_column(Uuid(as_uuid=True))
    is_read: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    id_user: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id_user", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )


class VolunteerRequest(Base):
    __tablename__ = "volunteer_requests"

    id_volunt_req: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
        server_default=text("gen_random_uuid()"),
    )
    availability: Mapped[str | None] = mapped_column(String)
    skills: Mapped[str | None] = mapped_column(String)
    motivations: Mapped[str | None] = mapped_column(String)
    request_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    status: Mapped[str] = mapped_column(
        request_status_type,
        nullable=False,
        default="Submissive",
        server_default=text("'Submissive'::request_status"),
    )
    reply_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reason: Mapped[str | None] = mapped_column(String)
    id_user_response: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id_user"),
    )
    id_user_request: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id_user"),
        nullable=False,
    )


class HelpRequest(Base):
    __tablename__ = "help_requests"

    id_help_req: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
        server_default=text("gen_random_uuid()"),
    )
    nature_need: Mapped[str | None] = mapped_column(String)
    address: Mapped[str | None] = mapped_column(String)
    request_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    status: Mapped[str] = mapped_column(
        request_status_type,
        nullable=False,
        default="Submissive",
        server_default=text("'Submissive'::request_status"),
    )
    reply_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reason: Mapped[str | None] = mapped_column(String)
    help_request_type: Mapped[str | None] = mapped_column(String)
    denomination: Mapped[str | None] = mapped_column(String)
    registration_number: Mapped[str | None] = mapped_column(String)
    representative_name: Mapped[str | None] = mapped_column(String)
    representative_role: Mapped[str | None] = mapped_column(String)
    public_support: Mapped[str | None] = mapped_column(String)
    number_of_people: Mapped[int | None] = mapped_column(Integer)
    household_composition: Mapped[str | None] = mapped_column(String)
    employment_status: Mapped[str | None] = mapped_column(String)
    income: Mapped[Decimal | None] = mapped_column(Numeric)
    id_user_response: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id_user"),
    )
    id_user_request: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id_user"),
    )


class SupportingDocument(Base):
    __tablename__ = "supporting_documents"

    id_help_req: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("help_requests.id_help_req", ondelete="CASCADE"),
        primary_key=True,
    )
    id_supp_doc: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
        server_default=text("gen_random_uuid()"),
    )
    document_url: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str | None] = mapped_column(String)
