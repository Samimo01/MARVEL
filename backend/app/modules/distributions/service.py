"""Logique métier du module distributions."""

from collections import defaultdict
from datetime import UTC, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.distributions import repository as repo
from app.modules.distributions.models import (
    Distribution,
    DistributionLine,
)
from app.modules.distributions.schemas import (
    DistributionCreate,
    DistributionUpdate,
)
from app.modules.notifications.models import Notification


class DistributionNotFoundError(Exception):
    pass


class DistributionConflictError(Exception):
    pass


class DistributionValidationError(Exception):
    pass


def _commit(session: Session) -> None:
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise DistributionConflictError(
            "Une contrainte de la base de données empêche cette opération."
        ) from exc


def _get_distribution(
    session: Session,
    distribution_id: UUID,
    *,
    for_update: bool = False,
) -> Distribution:
    distribution = repo.get_distribution(
        session,
        distribution_id,
        for_update=for_update,
    )

    if distribution is None:
        raise DistributionNotFoundError(
            "Distribution introuvable."
        )

    return distribution


def _validate_beneficiary_file(
    session: Session,
    beneficiary_file_id: UUID,
) -> None:
    beneficiary_file = repo.get_beneficiary_file(
        session,
        beneficiary_file_id,
    )

    if beneficiary_file is None:
        raise DistributionNotFoundError(
            "Dossier bénéficiaire introuvable."
        )

    if beneficiary_file.status != "activated":
        raise DistributionConflictError(
            "Le dossier bénéficiaire n'est pas actif."
        )


def _get_line_value(line, field: str):
    """Récupérer une valeur depuis un dictionnaire ou un schéma Pydantic."""
    if isinstance(line, dict):
        return line[field]

    return getattr(line, field)


def _validate_lines(
    session: Session,
    lines,
) -> None:
    if not lines:
        raise DistributionValidationError(
            "Une distribution doit contenir au moins une ligne."
        )

    for line in lines:
        stock_id = _get_line_value(line, "id_stock")
        quantity = _get_line_value(line, "quantity")

        if quantity <= 0:
            raise DistributionValidationError(
                "La quantité doit être strictement positive."
            )

        stock = repo.get_stock(session, stock_id)

        if stock is None:
            raise DistributionNotFoundError(
                f"Stock {stock_id} introuvable."
            )


def create_distribution(
    session: Session,
    payload: DistributionCreate,
    user_id: UUID,
) -> Distribution:
    _validate_beneficiary_file(
        session,
        payload.id_ben_file,
    )

    _validate_lines(session, payload.lines)

    distribution = Distribution(
        id_ben_file=payload.id_ben_file,
        distribution_date=payload.distribution_date,
        created_by=user_id,
        status="Planned",
    )

    distribution.lines = [
        DistributionLine(
            id_stock=line.id_stock,
            quantity=line.quantity,
        )
        for line in payload.lines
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
        raise DistributionValidationError(
            "La date de début doit précéder la date de fin."
        )

    return repo.list_distributions(
        session,
        status=status,
        id_ben_file=id_ben_file,
        date_from=date_from,
        date_to=date_to,
    )


def update_distribution(
    session: Session,
    distribution_id: UUID,
    payload: DistributionUpdate,
) -> Distribution:
    distribution = _get_distribution(
        session,
        distribution_id,
        for_update=True,
    )

    if distribution.status != "Planned":
        raise DistributionConflictError(
            "Seules les distributions planifiées peuvent être modifiées."
        )

    values = payload.model_dump(exclude_unset=True)

    if values.get("id_ben_file") is not None:
        _validate_beneficiary_file(
            session,
            values["id_ben_file"],
        )
        distribution.id_ben_file = values["id_ben_file"]

    if "distribution_date" in values:
        distribution.distribution_date = values["distribution_date"]

    if values.get("lines") is not None:
        _validate_lines(session, values["lines"])

        distribution.lines.clear()
        session.flush()

        distribution.lines = [
            DistributionLine(
                id_stock=_get_line_value(line, "id_stock"),
                quantity=_get_line_value(line, "quantity"),
            )
            for line in values["lines"]
        ]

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

    if distribution.status != "Planned":
        raise DistributionConflictError(
            "La sortie du stock est possible uniquement pour une distribution planifiée."
        )

    required_quantities: dict[UUID, Decimal] = defaultdict(
        lambda: Decimal("0")
    )

    for line in distribution.lines:
        required_quantities[line.id_stock] += line.quantity

    locked_stocks = {}

    for stock_id in sorted(required_quantities, key=str):
        stock = repo.get_stock(
            session,
            stock_id,
            for_update=True,
        )

        if stock is None:
            raise DistributionNotFoundError(
                f"Stock {stock_id} introuvable."
            )

        locked_stocks[stock_id] = stock

    for stock_id, required in required_quantities.items():
        stock = locked_stocks[stock_id]

        if stock.available_quantity < required:
            raise DistributionConflictError(
                f"Stock insuffisant pour {stock.title}. "
                f"Disponible : {stock.available_quantity}, "
                f"nécessaire : {required}."
            )

    for stock_id, required in required_quantities.items():
        locked_stocks[stock_id].available_quantity -= required

    distribution.status = "Exited"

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

    if distribution.status != "Exited":
        raise DistributionConflictError(
            "La livraison doit avoir fait l'objet d'une sortie de stock."
        )

    beneficiary_user_id = repo.get_beneficiary_user_id(
        session,
        distribution.id_ben_file,
    )

    distribution.status = "Delivered_confirmed"

    if beneficiary_user_id is not None:
        notification = Notification(
            title="Distribution confirmée",
            message="Votre distribution a été remise avec succès.",
            sent_at=datetime.now(UTC),
            entity_type="distribution",
            entity_id=distribution.id_distribution,
            id_user=beneficiary_user_id,
        )

        session.add(notification)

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

    if distribution.status == "Canceled":
        raise DistributionConflictError(
            "Cette distribution est déjà annulée."
        )

    if distribution.status == "Delivered_confirmed":
        raise DistributionConflictError(
            "Une distribution déjà remise ne peut pas être annulée."
        )

    if distribution.status == "Exited":
        restored_quantities: dict[UUID, Decimal] = defaultdict(
            lambda: Decimal("0")
        )

        for line in distribution.lines:
            restored_quantities[line.id_stock] += line.quantity

        for stock_id in sorted(restored_quantities, key=str):
            stock = repo.get_stock(
                session,
                stock_id,
                for_update=True,
            )

            if stock is None:
                raise DistributionNotFoundError(
                    f"Stock {stock_id} introuvable."
                )

            stock.available_quantity += restored_quantities[stock_id]

    distribution.status = "Canceled"

    _commit(session)

    return _get_distribution(session, distribution_id)
