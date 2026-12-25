"""Logique métier du module distributions."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.distributions import repository
from app.modules.distributions.models import (
    Distribution,
    DistributionLine,
)
from app.modules.notifications.models import Notification
from app.modules.requests.models import BeneficiaryFile, HelpRequest
from app.modules.stock.models import Stock


class DistributionError(Exception):
    """Erreur métier du module distributions."""

    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def _commit(session: Session) -> None:
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise DistributionError(
            "Opération impossible : données liées ou contraintes invalides.",
            409,
        ) from exc


def _get_distribution(
    session: Session,
    distribution_id: UUID,
    *,
    for_update: bool = False,
) -> Distribution:
    distribution = repository.get_distribution(
        session,
        distribution_id,
        for_update=for_update,
    )

    if distribution is None:
        raise DistributionError("Distribution introuvable.", 404)

    return distribution


def _validate_beneficiary_file(
    session: Session,
    beneficiary_file_id: UUID,
) -> BeneficiaryFile:
    beneficiary_file = session.get(BeneficiaryFile, beneficiary_file_id)

    if beneficiary_file is None:
        raise DistributionError("Dossier bénéficiaire introuvable.", 404)

    return beneficiary_file


def _validate_lines(
    session: Session,
    lines,
) -> list[tuple[Stock, Decimal]]:
    if not lines:
        raise DistributionError(
            "Une distribution doit contenir au moins un article.",
            422,
        )

    stock_ids = [line.id_stock for line in lines]

    if len(stock_ids) != len(set(stock_ids)):
        raise DistributionError(
            "Un même article ne peut pas apparaître plusieurs fois.",
            422,
        )

    validated_lines = []

    for line in lines:
        stock = repository.get_stock(session, line.id_stock)

        if stock is None:
            raise DistributionError(
                f"Article de stock introuvable : {line.id_stock}.",
                404,
            )

        if line.quantity <= 0:
            raise DistributionError(
                "La quantité doit être supérieure à zéro.",
                422,
            )

        validated_lines.append((stock, line.quantity))

    return validated_lines


def create_distribution(
    session: Session,
    *,
    id_ben_file: UUID,
    distribution_date: datetime | None,
    lines,
    created_by: UUID,
) -> Distribution:
    _validate_beneficiary_file(session, id_ben_file)
    validated_lines = _validate_lines(session, lines)

    distribution = Distribution(
        id_ben_file=id_ben_file,
        distribution_date=distribution_date,
        created_by=created_by,
        status="Planifier",
    )

    distribution.lines = [
        DistributionLine(
            id_stock=stock.id_stock,
            quantity=quantity,
        )
        for stock, quantity in validated_lines
    ]

    session.add(distribution)
    _commit(session)

    return _get_distribution(
        session,
        distribution.id_distribution,
    )


def get_distribution(
    session: Session,
    distribution_id: UUID,
) -> Distribution:
    return _get_distribution(session, distribution_id)


def get_distributions(
    session: Session,
    *,
    status: str | None = None,
    id_ben_file: UUID | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> list[Distribution]:
    if date_from and date_to and date_from > date_to:
        raise DistributionError(
            "La date de début doit précéder la date de fin.",
            422,
        )

    return repository.list_distributions(
        session,
        status=status,
        id_ben_file=id_ben_file,
        date_from=date_from,
        date_to=date_to,
    )


def update_distribution(
    session: Session,
    distribution_id: UUID,
    *,
    changes: dict,
) -> Distribution:
    distribution = _get_distribution(
        session,
        distribution_id,
        for_update=True,
    )

    if distribution.status != "Planifier":
        raise DistributionError(
            "Seule une distribution planifiée peut être modifiée.",
            409,
        )

    if "id_ben_file" in changes and changes["id_ben_file"] is not None:
        _validate_beneficiary_file(session, changes["id_ben_file"])
        distribution.id_ben_file = changes["id_ben_file"]

    if "distribution_date" in changes:
        distribution.distribution_date = changes["distribution_date"]

    if "lines" in changes and changes["lines"] is not None:
        validated_lines = _validate_lines(session, changes["lines"])

        distribution.lines.clear()

        for stock, quantity in validated_lines:
            distribution.lines.append(
                DistributionLine(
                    id_stock=stock.id_stock,
                    quantity=quantity,
                )
            )

    _commit(session)

    return _get_distribution(session, distribution_id)


def stock_out(
    session: Session,
    distribution_id: UUID,
) -> Distribution:
    distribution = _get_distribution(
        session,
        distribution_id,
        for_update=True,
    )

    if distribution.status != "Planifier":
        raise DistributionError(
            "La sortie de stock est autorisée uniquement pour une distribution planifiée.",
            409,
        )

    if not distribution.lines:
        raise DistributionError(
            "Impossible d'effectuer une sortie sans articles.",
            422,
        )

    stocks_to_update: list[tuple[Stock, Decimal]] = []

    for line in distribution.lines:
        stock = repository.get_stock(
            session,
            line.id_stock,
            for_update=True,
        )

        if stock is None:
            raise DistributionError(
                f"Article de stock introuvable : {line.id_stock}.",
                404,
            )

        if stock.available_quantity < line.quantity:
            raise DistributionError(
                f"Stock insuffisant pour l'article « {stock.title} ». "
                f"Disponible : {stock.available_quantity}, "
                f"demandé : {line.quantity}.",
                409,
            )

        stocks_to_update.append((stock, line.quantity))

    for stock, quantity in stocks_to_update:
        stock.available_quantity -= quantity

    distribution.status = "Sortie_effectuer"

    _commit(session)

    return _get_distribution(session, distribution_id)


def confirm_delivery(
    session: Session,
    distribution_id: UUID,
) -> Distribution:
    distribution = _get_distribution(
        session,
        distribution_id,
        for_update=True,
    )

    if distribution.status != "Sortie_effectuer":
        raise DistributionError(
            "La remise ne peut être confirmée qu'après la sortie du stock.",
            409,
        )

    beneficiary_file = _validate_beneficiary_file(
        session,
        distribution.id_ben_file,
    )

    help_request = session.get(
        HelpRequest,
        beneficiary_file.id_help_req,
    )

    if help_request and help_request.id_user_request:
        session.add(
            Notification(
                id_user=help_request.id_user_request,
                title="Distribution effectuée",
                message="Votre aide a été remise. La distribution est confirmée.",
                entity_type="distribution",
                entity_id=distribution.id_distribution,
            )
        )

    distribution.status = "Remise_Confirmer"

    _commit(session)

    return _get_distribution(session, distribution_id)


def cancel_distribution(
    session: Session,
    distribution_id: UUID,
) -> Distribution:
    distribution = _get_distribution(
        session,
        distribution_id,
        for_update=True,
    )

    if distribution.status == "Annuler":
        raise DistributionError(
            "Cette distribution est déjà annulée.",
            409,
        )

    if distribution.status == "Remise_Confirmer":
        raise DistributionError(
            "Une distribution déjà remise ne peut pas être annulée.",
            409,
        )

    if distribution.status == "Sortie_effectuer":
        for line in distribution.lines:
            stock = repository.get_stock(
                session,
                line.id_stock,
                for_update=True,
            )

            if stock is None:
                raise DistributionError(
                    f"Impossible de réintégrer l'article {line.id_stock} : "
                    "stock introuvable.",
                    404,
                )

            stock.available_quantity += line.quantity

    elif distribution.status != "Planifier":
        raise DistributionError(
            "Transition de statut non autorisée.",
            409,
        )

    distribution.status = "Annuler"

    _commit(session)

    return _get_distribution(session, distribution_id)