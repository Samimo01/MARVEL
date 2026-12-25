"""Modèles SQLAlchemy du module distributions."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    Uuid,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ENUM
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


distribution_status_type = ENUM(
    "Planned",
    "Exited",
    "Delivered_confirmed",
    "Canceled",
    name="distribution_status",
    create_type=False,
)


class Distribution(Base):
    __tablename__ = "distributions"

    __table_args__ = (
        Index("idx_distributions_ben_file", "id_ben_file"),
        Index("idx_distributions_user", "id_user"),
    )

    id_distribution: Mapped[UUID] = mapped_column(
        "id_distrib",
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    distribution_date: Mapped[datetime | None] = mapped_column(
        "planned_at",
        DateTime(timezone=True),
    )

    status: Mapped[str] = mapped_column(
        distribution_status_type,
        nullable=False,
        default="Planned",
        server_default="Planned",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    id_ben_file: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey(
            "beneficiary_files.id_ben_file",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    created_by: Mapped[UUID | None] = mapped_column(
        "id_user",
        Uuid(as_uuid=True),
        ForeignKey("users.id_user", ondelete="SET NULL"),
    )

    lines: Mapped[list["DistributionLine"]] = relationship(
        back_populates="distribution",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class DistributionLine(Base):
    __tablename__ = "distribution_lines"

    __table_args__ = (
        Index("idx_distribution_lines_distrib", "id_distrib"),
        Index("idx_distribution_lines_stock", "id_stock"),
    )

    id_distribution: Mapped[UUID] = mapped_column(
        "id_distrib",
        Uuid(as_uuid=True),
        ForeignKey(
            "distributions.id_distrib",
            ondelete="CASCADE",
        ),
        primary_key=True,
    )

    id_distribution_line: Mapped[UUID] = mapped_column(
        "id_distrib_n",
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    quantity: Mapped[Decimal] = mapped_column(
        Numeric(15, 2),
        nullable=False,
    )

    id_stock: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey(
            "stocks.id_stock",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )

    distribution: Mapped["Distribution"] = relationship(
        back_populates="lines",
    )