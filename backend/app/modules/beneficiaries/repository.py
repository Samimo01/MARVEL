"""Accès aux données du module beneficiaries."""

from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.modules.auth.models import User
from app.modules.distributions.models import Distribution
from app.modules.requests.models import BeneficiaryFile, HelpRequest


def list_beneficiary_files(
    db: Session,
    *,
    status: str | None,
    search: str | None,
    limit: int,
    offset: int,
) -> tuple[list[tuple[BeneficiaryFile, HelpRequest, User]], int]:
    statement = (
        select(BeneficiaryFile, HelpRequest, User)
        .join(
            HelpRequest,
            BeneficiaryFile.id_help_req == HelpRequest.id_help_req,
        )
        .join(
            User,
            HelpRequest.id_user_request == User.id_user,
        )
    )

    count_statement = (
        select(func.count(BeneficiaryFile.id_ben_file))
        .select_from(BeneficiaryFile)
        .join(
            HelpRequest,
            BeneficiaryFile.id_help_req == HelpRequest.id_help_req,
        )
        .join(
            User,
            HelpRequest.id_user_request == User.id_user,
        )
    )

    if status is not None:
        statement = statement.where(BeneficiaryFile.status == status)
        count_statement = count_statement.where(BeneficiaryFile.status == status)

    if search:
        term = f"%{search.strip()}%"
        search_filter = or_(
            User.firstname.ilike(term),
            User.lastname.ilike(term),
            User.nickname.ilike(term),
            User.email.ilike(term),
            HelpRequest.denomination.ilike(term),
            HelpRequest.registration_number.ilike(term),
        )
        statement = statement.where(search_filter)
        count_statement = count_statement.where(search_filter)

    total = db.scalar(count_statement) or 0

    statement = (
        statement.order_by(
            BeneficiaryFile.created_at.desc(),
            BeneficiaryFile.id_ben_file,
        )
        .limit(limit)
        .offset(offset)
    )

    rows = db.execute(statement).all()
    return [(row[0], row[1], row[2]) for row in rows], total


def get_beneficiary_file(
    db: Session,
    beneficiary_file_id: UUID,
    *,
    for_update: bool = False,
) -> BeneficiaryFile | None:
    statement = select(BeneficiaryFile).where(BeneficiaryFile.id_ben_file == beneficiary_file_id)

    if for_update:
        statement = statement.with_for_update()

    return db.scalar(statement)


def get_beneficiary_file_detail(
    db: Session,
    beneficiary_file_id: UUID,
) -> tuple[BeneficiaryFile, HelpRequest, User] | None:
    statement = (
        select(BeneficiaryFile, HelpRequest, User)
        .join(
            HelpRequest,
            BeneficiaryFile.id_help_req == HelpRequest.id_help_req,
        )
        .join(
            User,
            HelpRequest.id_user_request == User.id_user,
        )
        .where(BeneficiaryFile.id_ben_file == beneficiary_file_id)
    )

    row = db.execute(statement).first()
    if row is None:
        return None

    return row[0], row[1], row[2]


def get_beneficiary_file_for_user(
    db: Session,
    user_id: UUID,
) -> tuple[BeneficiaryFile, HelpRequest, User] | None:
    statement = (
        select(BeneficiaryFile, HelpRequest, User)
        .join(
            HelpRequest,
            BeneficiaryFile.id_help_req == HelpRequest.id_help_req,
        )
        .join(
            User,
            HelpRequest.id_user_request == User.id_user,
        )
        .where(HelpRequest.id_user_request == user_id)
        .order_by(
            BeneficiaryFile.created_at.desc(),
            BeneficiaryFile.id_ben_file,
        )
        .limit(1)
    )

    row = db.execute(statement).first()
    if row is None:
        return None

    return row[0], row[1], row[2]


def list_beneficiary_distributions(
    db: Session,
    beneficiary_file_id: UUID,
) -> list[Distribution]:
    statement = (
        select(Distribution)
        .options(selectinload(Distribution.lines))
        .where(Distribution.id_ben_file == beneficiary_file_id)
        .order_by(
            Distribution.created_at.desc(),
            Distribution.id_distribution,
        )
    )

    return list(db.scalars(statement).all())
