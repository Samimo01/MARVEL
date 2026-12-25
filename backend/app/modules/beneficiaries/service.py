"""Logique métier du module beneficiaries."""

from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.modules.beneficiaries import repository as repo
from app.modules.distributions.schemas import DistributionOut
from app.modules.requests.models import BeneficiaryFile


class BeneficiaryFileNotFoundError(Exception):
    pass


class BeneficiaryFileConflictError(Exception):
    pass


class BeneficiaryFileValidationError(Exception):
    pass


def _normalize_status(status: str | None) -> str | None:
    if status is None:
        return None

    statuses = {
        "Actif": "activated",
        "activated": "activated",
        "Suspendu": "Suspended",
        "Suspended": "Suspended",
        "Clôturé": "Closed",
        "Cloture": "Closed",
        "Closed": "Closed",
    }

    normalized = statuses.get(status)
    if normalized is None:
        raise BeneficiaryFileValidationError(
            "Statut invalide. Valeurs acceptées : Actif, Suspendu ou Clôturé."
        )

    return normalized


def _build_detail(
    db: Session,
    beneficiary_file: BeneficiaryFile,
    help_request,
    beneficiary,
) -> dict:
    distributions = repo.list_beneficiary_distributions(
        db,
        beneficiary_file.id_ben_file,
    )

    return {
        "id_ben_file": beneficiary_file.id_ben_file,
        "status": beneficiary_file.status,
        "created_at": beneficiary_file.created_at,
        "beneficiary": beneficiary,
        "origin_request": help_request,
        "distributions_received": distributions,
    }


def get_beneficiary_files(
    db: Session,
    *,
    status: str | None,
    search: str | None,
    page: int,
    page_size: int,
) -> dict:
    if page < 1 or page_size < 1 or page_size > 100:
        raise BeneficiaryFileValidationError(
            "La page doit être positive et page_size doit être compris entre 1 et 100."
        )

    normalized_status = _normalize_status(status)

    rows, total = repo.list_beneficiary_files(
        db,
        status=normalized_status,
        search=search.strip() if search and search.strip() else None,
        limit=page_size,
        offset=(page - 1) * page_size,
    )

    items = [
        {
            "id_ben_file": beneficiary_file.id_ben_file,
            "status": beneficiary_file.status,
            "created_at": beneficiary_file.created_at,
            "beneficiary": beneficiary,
            "origin_request": help_request,
        }
        for beneficiary_file, help_request, beneficiary in rows
    ]

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_beneficiary_file_detail(
    db: Session,
    beneficiary_file_id: UUID,
) -> dict:
    result = repo.get_beneficiary_file_detail(
        db,
        beneficiary_file_id,
    )

    if result is None:
        raise BeneficiaryFileNotFoundError("Dossier bénéficiaire introuvable.")

    beneficiary_file, help_request, beneficiary = result

    return _build_detail(
        db,
        beneficiary_file,
        help_request,
        beneficiary,
    )


def get_my_beneficiary_file(
    db: Session,
    user_id: UUID,
) -> dict:
    result = repo.get_beneficiary_file_for_user(
        db,
        user_id,
    )

    if result is None:
        raise BeneficiaryFileNotFoundError(
            "Aucun dossier bénéficiaire n'est associé à votre compte."
        )

    beneficiary_file, help_request, beneficiary = result

    return _build_detail(
        db,
        beneficiary_file,
        help_request,
        beneficiary,
    )


def get_beneficiary_distributions(
    db: Session,
    beneficiary_file_id: UUID,
) -> list[DistributionOut]:
    beneficiary_file = repo.get_beneficiary_file(
        db,
        beneficiary_file_id,
    )

    if beneficiary_file is None:
        raise BeneficiaryFileNotFoundError("Dossier bénéficiaire introuvable.")

    return repo.list_beneficiary_distributions(
        db,
        beneficiary_file_id,
    )


def update_beneficiary_file_status(
    db: Session,
    beneficiary_file_id: UUID,
    new_status: str,
) -> BeneficiaryFile:
    normalized_status = _normalize_status(new_status)

    if normalized_status not in ("activated", "Suspended"):
        raise BeneficiaryFileValidationError(
            "La clôture doit être effectuée avec l'opération dédiée."
        )

    beneficiary_file = repo.get_beneficiary_file(
        db,
        beneficiary_file_id,
        for_update=True,
    )

    if beneficiary_file is None:
        raise BeneficiaryFileNotFoundError("Dossier bénéficiaire introuvable.")

    if beneficiary_file.status == "Closed":
        raise BeneficiaryFileConflictError(
            "Un dossier clôturé ne peut pas être réactivé ou modifié."
        )

    try:
        beneficiary_file.status = normalized_status
        db.commit()
        db.refresh(beneficiary_file)
    except SQLAlchemyError:
        db.rollback()
        raise

    return beneficiary_file


def close_beneficiary_file(
    db: Session,
    beneficiary_file_id: UUID,
) -> BeneficiaryFile:
    beneficiary_file = repo.get_beneficiary_file(
        db,
        beneficiary_file_id,
        for_update=True,
    )

    if beneficiary_file is None:
        raise BeneficiaryFileNotFoundError("Dossier bénéficiaire introuvable.")

    if beneficiary_file.status == "Closed":
        raise BeneficiaryFileConflictError("Ce dossier bénéficiaire est déjà clôturé.")

    try:
        beneficiary_file.status = "Closed"
        db.commit()
        db.refresh(beneficiary_file)
    except SQLAlchemyError:
        db.rollback()
        raise

    return beneficiary_file
