"""Modèles SQLAlchemy du module distributions."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Distribution(Base):
    __tablename__ = "distributions"

    id_distribution: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    id_ben_file: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("beneficiary_files.id_ben_file"),
        nullable=False,
        index=True,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="Planifier",
        server_default="Planifier",
        index=True,
    )

    distribution_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
    )

    created_by: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id_user"),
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
        onupdate=func.now(),
    )

    lines: Mapped[list["DistributionLine"]] = relationship(
        back_populates="distribution",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class DistributionLine(Base):
    __tablename__ = "distribution_lines"
    __table_args__ = (
        UniqueConstraint(
            "id_distribution",
            "id_stock",
            name="uq_distribution_lines_distribution_stock",
        ),
    )

    id_distribution_line: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    id_distribution: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("distributions.id_distribution", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    id_stock: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("stocks.id_stock"),
        nullable=False,
    )

    quantity: Mapped[Decimal] = mapped_column(
        Numeric(15, 2),
        nullable=False,
    )

    distribution: Mapped["Distribution"] = relationship(
        back_populates="lines",
    )