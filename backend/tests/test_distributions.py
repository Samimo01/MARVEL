"""Tests du module distributions (DIS-01 à DIS-07)."""

from collections.abc import Iterator
from decimal import Decimal
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import String, create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.modules.auth.cookies import ACCESS_TOKEN_COOKIE
from app.modules.auth.models import (
    RefreshToken,
    RevokedToken,
    Role,
    RoleAssignment,
    User,
)
from app.modules.distributions.models import Distribution, DistributionLine
from app.modules.natural_donations.models import ObjectType
from app.modules.notifications.models import Notification
from app.modules.requests.models import BeneficiaryFile, HelpRequest
from app.modules.stock.models import Stock


# ============================================================
# FIXTURE
# ============================================================

@pytest.fixture()
def distribution_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    """Crée une base SQLite isolée pour les tests de distributions."""

    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        "test-jwt-secret-for-tests-at-least-32-bytes",
    )
    monkeypatch.setattr(settings, "access_token_expire_minutes", 30 * 24 * 60)

    # Les ENUM PostgreSQL sont remplacés par String pour SQLite.
    monkeypatch.setattr(
        Distribution.__table__.c.status,
        "type",
        String(),
    )
    monkeypatch.setattr(
        Distribution.__table__.c.status,
        "server_default",
        None,
    )
    monkeypatch.setattr(
        BeneficiaryFile.__table__.c.status,
        "type",
        String(),
    )
    monkeypatch.setattr(
        BeneficiaryFile.__table__.c.status,
        "server_default",
        None,
    )
    monkeypatch.setattr(
        HelpRequest.__table__.c.status,
        "type",
        String(),
    )
    monkeypatch.setattr(
        HelpRequest.__table__.c.status,
        "server_default",
        None,
    )

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    # Fonction PostgreSQL utilisée par les UUID générés en base.
    @event.listens_for(engine, "connect")
    def register_sqlite_functions(dbapi_connection, connection_record):
        dbapi_connection.create_function(
            "gen_random_uuid",
            0,
            lambda: uuid4().hex,
        )

    test_tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        ObjectType.__table__,
        HelpRequest.__table__,
        BeneficiaryFile.__table__,
        Stock.__table__,
        Distribution.__table__,
        DistributionLine.__table__,
        Notification.__table__,
    ]

    Base.metadata.create_all(engine, tables=test_tables)

    test_session = sessionmaker(
        bind=engine,
        autoflush=False,
        expire_on_commit=False,
    )

    monkeypatch.setattr("app.main.SessionLocal", test_session)

    def override_get_db() -> Iterator[Session]:
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            yield client, test_session
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(engine, tables=test_tables)
        engine.dispose()


# ============================================================
# HELPERS
# ============================================================

def _register_test_user(
    client: TestClient,
    email: str,
) -> tuple[UUID, str]:
    response = client.post(
        "/api/v1/auth/register",
        data={
            "firstname": "User",
            "lastname": "Test",
            "email": email,
            "password": "a-very-strong-password",
            "tel": "0612345678",
        },
    )

    assert response.status_code == 201, response.text

    token = response.cookies.get(ACCESS_TOKEN_COOKIE)
    assert token

    return UUID(response.json()["id_user"]), token


def _assign_administrator_role(test_session, user_id: UUID) -> None:
    with test_session() as session:
        role = session.scalar(
            select(Role).where(Role.role_name == "Administrator")
        )

        if role is None:
            role = Role(role_name="Administrator")
            session.add(role)
            session.flush()

        session.add(
            RoleAssignment(
                id_user=user_id,
                id_role=role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()


def _assign_stock_manager_role(test_session, user_id: UUID) -> None:
    with test_session() as session:
        role = session.scalar(
            select(Role).where(Role.role_name == "Stock_Manager")
        )

        if role is None:
            role = Role(role_name="Stock_Manager")
            session.add(role)
            session.flush()

        session.add(
            RoleAssignment(
                id_user=user_id,
                id_role=role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()


def _assign_volunteer_role(test_session, user_id: UUID) -> None:
    with test_session() as session:
        role = session.scalar(
            select(Role).where(Role.role_name == "Volunteer")
        )

        if role is None:
            role = Role(role_name="Volunteer")
            session.add(role)
            session.flush()

        session.add(
            RoleAssignment(
                id_user=user_id,
                id_role=role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()


def _create_beneficiary_file(
    test_session,
    user_id: UUID,
    *,
    case_status: str = "activated",
) -> UUID:
    """Crée une demande d'aide et son dossier bénéficiaire."""

    with test_session() as session:
        help_request = HelpRequest(
            id_user_request=user_id,
        )
        session.add(help_request)
        session.flush()

        beneficiary_file = BeneficiaryFile(
            id_help_req=help_request.id_help_req,
            status=case_status,
        )
        session.add(beneficiary_file)
        session.commit()

        return beneficiary_file.id_ben_file


def _create_stock(
    test_session,
    *,
    title: str = "Stock de test",
    quantity: Decimal = Decimal("100.00"),
) -> UUID:
    with test_session() as session:
        stock = Stock(
            title=title,
            available_quantity=quantity,
        )
        session.add(stock)
        session.commit()

        return stock.id_stock


def _create_distribution(
    client: TestClient,
    headers: dict,
    beneficiary_file_id: UUID,
    stock_id: UUID,
    *,
    quantity: str = "10.00",
) -> dict:
    response = client.post(
        "/api/v1/distributions",
        json={
            "id_ben_file": str(beneficiary_file_id),
            "distribution_date": "2026-12-25T10:00:00Z",
            "lines": [
                {
                    "id_stock": str(stock_id),
                    "quantity": quantity,
                }
            ],
        },
        headers=headers,
    )

    assert response.status_code == 201, response.text
    return response.json()


# ============================================================
# DIS-01 : CRÉATION D'UNE DISTRIBUTION
# ============================================================

def test_dis01_create_distribution(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis01_admin@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    response = client.post(
        "/api/v1/distributions",
        json={
            "id_ben_file": str(beneficiary_file_id),
            "lines": [
                {
                    "id_stock": str(stock_id),
                    "quantity": "10.50",
                }
            ],
        },
        headers=headers,
    )

    assert response.status_code == 201, response.text

    data = response.json()

    assert data["id_ben_file"] == str(beneficiary_file_id)
    assert data["status"] == "Planned"
    assert data["created_by"] == str(user_id)
    assert len(data["lines"]) == 1
    assert data["lines"][0]["id_stock"] == str(stock_id)
    assert data["lines"][0]["quantity"] == "10.50"

    # La création ne doit pas modifier le stock.
    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("100.00")


def test_dis01_rejects_inactive_beneficiary_file(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis01_inactive@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
        case_status="Suspended",
    )
    stock_id = _create_stock(test_session)

    response = client.post(
        "/api/v1/distributions",
        json={
            "id_ben_file": str(beneficiary_file_id),
            "lines": [
                {
                    "id_stock": str(stock_id),
                    "quantity": "5",
                }
            ],
        },
        headers=headers,
    )

    assert response.status_code == 409


def test_dis01_rejects_unknown_beneficiary_and_stock(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis01_unknown@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )

    missing_stock = client.post(
        "/api/v1/distributions",
        json={
            "id_ben_file": str(beneficiary_file_id),
            "lines": [
                {
                    "id_stock": str(uuid4()),
                    "quantity": "5",
                }
            ],
        },
        headers=headers,
    )
    assert missing_stock.status_code == 404

    missing_file = client.post(
        "/api/v1/distributions",
        json={
            "id_ben_file": str(uuid4()),
            "lines": [
                {
                    "id_stock": str(_create_stock(test_session)),
                    "quantity": "5",
                }
            ],
        },
        headers=headers,
    )
    assert missing_file.status_code == 404


def test_dis01_rejects_invalid_quantities(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis01_quantity@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    for quantity in ("0", "-1"):
        response = client.post(
            "/api/v1/distributions",
            json={
                "id_ben_file": str(beneficiary_file_id),
                "lines": [
                    {
                        "id_stock": str(stock_id),
                        "quantity": quantity,
                    }
                ],
            },
            headers=headers,
        )
        assert response.status_code == 422


# ============================================================
# DIS-02 ET DIS-03 : LISTE, FILTRES ET DÉTAIL
# ============================================================

def test_dis02_and_dis03_list_filters_and_detail(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis02_list@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    first = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )
    second = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
        quantity="20.00",
    )

    listed = client.get(
        "/api/v1/distributions",
        headers=headers,
    )
    assert listed.status_code == 200
    assert len(listed.json()) == 2

    by_status = client.get(
        "/api/v1/distributions?status=Planned",
        headers=headers,
    )
    assert by_status.status_code == 200
    assert len(by_status.json()) == 2

    by_beneficiary = client.get(
        f"/api/v1/distributions?id_ben_file={beneficiary_file_id}",
        headers=headers,
    )
    assert by_beneficiary.status_code == 200
    assert len(by_beneficiary.json()) == 2

    by_date = client.get(
        "/api/v1/distributions"
        "?date_from=2020-01-01T00:00:00Z"
        "&date_to=2035-12-31T23:59:59Z",
        headers=headers,
    )
    assert by_date.status_code == 200
    assert len(by_date.json()) == 2

    detail = client.get(
        f"/api/v1/distributions/{first['id_distribution']}",
        headers=headers,
    )
    assert detail.status_code == 200
    assert detail.json()["id_distribution"] == first["id_distribution"]
    assert len(detail.json()["lines"]) == 1

    assert second["id_distribution"] != first["id_distribution"]


def test_dis02_rejects_invalid_date_range(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis02_dates@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    response = client.get(
        "/api/v1/distributions"
        "?date_from=2026-12-31T00:00:00Z"
        "&date_to=2026-01-01T00:00:00Z",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_dis03_returns_404_for_unknown_distribution(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis03_missing@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    response = client.get(
        f"/api/v1/distributions/{uuid4()}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404


# ============================================================
# DIS-04 : MODIFICATION D'UNE DISTRIBUTION
# ============================================================

def test_dis04_update_planned_distribution(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis04_update@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)
    second_stock_id = _create_stock(
        test_session,
        title="Deuxième stock",
    )

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )

    response = client.put(
        f"/api/v1/distributions/{distribution['id_distribution']}",
        json={
            "distribution_date": "2026-12-30T10:00:00Z",
            "lines": [
                {
                    "id_stock": str(second_stock_id),
                    "quantity": "25.00",
                }
            ],
        },
        headers=headers,
    )

    assert response.status_code == 200, response.text

    data = response.json()
    assert data["status"] == "Planned"
    assert data["lines"][0]["id_stock"] == str(second_stock_id)
    assert data["lines"][0]["quantity"] == "25.00"


def test_dis04_rejects_update_after_stock_out(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis04_exited@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )

    stock_out = client.post(
        f"/api/v1/distributions/{distribution['id_distribution']}/stock-out",
        headers=headers,
    )
    assert stock_out.status_code == 200

    update = client.put(
        f"/api/v1/distributions/{distribution['id_distribution']}",
        json={"distribution_date": "2026-12-31T10:00:00Z"},
        headers=headers,
    )

    assert update.status_code == 409


# ============================================================
# DIS-05 : SORTIE DU STOCK
# ============================================================

def test_dis05_stock_out_decreases_stock_quantity(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis05_stockout@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(
        test_session,
        quantity=Decimal("100.00"),
    )

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
        quantity="30.00",
    )

    response = client.post(
        f"/api/v1/distributions/{distribution['id_distribution']}/stock-out",
        headers=headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "Exited"

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("70.00")


def test_dis05_aggregates_duplicate_stock_lines(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis05_duplicate@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(
        test_session,
        quantity=Decimal("100.00"),
    )

    created = client.post(
        "/api/v1/distributions",
        json={
            "id_ben_file": str(beneficiary_file_id),
            "lines": [
                {"id_stock": str(stock_id), "quantity": "30"},
                {"id_stock": str(stock_id), "quantity": "20"},
            ],
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text

    response = client.post(
        f"/api/v1/distributions/{created.json()['id_distribution']}/stock-out",
        headers=headers,
    )

    assert response.status_code == 200

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("50.00")


def test_dis05_rejects_insufficient_stock_without_partial_decrement(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis05_insufficient@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    first_stock_id = _create_stock(
        test_session,
        title="Stock suffisant",
        quantity=Decimal("100.00"),
    )
    second_stock_id = _create_stock(
        test_session,
        title="Stock insuffisant",
        quantity=Decimal("2.00"),
    )

    created = client.post(
        "/api/v1/distributions",
        json={
            "id_ben_file": str(beneficiary_file_id),
            "lines": [
                {"id_stock": str(first_stock_id), "quantity": "10"},
                {"id_stock": str(second_stock_id), "quantity": "5"},
            ],
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text

    response = client.post(
        f"/api/v1/distributions/{created.json()['id_distribution']}/stock-out",
        headers=headers,
    )

    assert response.status_code == 409

    with test_session() as session:
        first_stock = session.get(Stock, first_stock_id)
        second_stock = session.get(Stock, second_stock_id)

        assert first_stock is not None
        assert second_stock is not None
        assert first_stock.available_quantity == Decimal("100.00")
        assert second_stock.available_quantity == Decimal("2.00")

        distribution = session.get(
            Distribution,
            UUID(created.json()["id_distribution"]),
        )
        assert distribution is not None
        assert distribution.status == "Planned"


def test_dis05_rejects_repeated_stock_out(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis05_repeat@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )
    distribution_id = distribution["id_distribution"]

    first = client.post(
        f"/api/v1/distributions/{distribution_id}/stock-out",
        headers=headers,
    )
    second = client.post(
        f"/api/v1/distributions/{distribution_id}/stock-out",
        headers=headers,
    )

    assert first.status_code == 200
    assert second.status_code == 409

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("90.00")


# ============================================================
# DIS-06 : CONFIRMATION DE LIVRAISON
# ============================================================

def test_dis06_confirm_delivery_and_create_notification(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis06_delivery@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )
    distribution_id = distribution["id_distribution"]

    stock_out = client.post(
        f"/api/v1/distributions/{distribution_id}/stock-out",
        headers=headers,
    )
    assert stock_out.status_code == 200

    response = client.post(
        f"/api/v1/distributions/{distribution_id}/confirm-delivery",
        headers=headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "Delivered_confirmed"

    with test_session() as session:
        notification = session.scalar(
            select(Notification).where(
                Notification.entity_id == UUID(distribution_id),
                Notification.entity_type == "distribution",
            )
        )

        assert notification is not None
        assert notification.id_user == user_id
        assert notification.title == "Distribution confirmée"


def test_dis06_rejects_confirmation_before_stock_out(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis06_before@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )

    response = client.post(
        f"/api/v1/distributions/{distribution['id_distribution']}/confirm-delivery",
        headers=headers,
    )

    assert response.status_code == 409


# ============================================================
# DIS-07 : ANNULATION ET RÉINTÉGRATION DU STOCK
# ============================================================

def test_dis07_cancel_planned_distribution(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis07_planned@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )

    response = client.post(
        f"/api/v1/distributions/{distribution['id_distribution']}/cancel",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "Canceled"

    # Une distribution Planned n'a pas encore modifié le stock.
    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("100.00")


def test_dis07_cancel_exited_distribution_restores_stock(
    distribution_client,
) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis07_restore@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(
        test_session,
        quantity=Decimal("100.00"),
    )

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
        quantity="30.00",
    )
    distribution_id = distribution["id_distribution"]

    stock_out = client.post(
        f"/api/v1/distributions/{distribution_id}/stock-out",
        headers=headers,
    )
    assert stock_out.status_code == 200

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("70.00")

    response = client.post(
        f"/api/v1/distributions/{distribution_id}/cancel",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "Canceled"

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("100.00")


def test_dis07_rejects_cancel_after_delivery(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis07_delivered@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )
    distribution_id = distribution["id_distribution"]

    client.post(
        f"/api/v1/distributions/{distribution_id}/stock-out",
        headers=headers,
    )
    client.post(
        f"/api/v1/distributions/{distribution_id}/confirm-delivery",
        headers=headers,
    )

    response = client.post(
        f"/api/v1/distributions/{distribution_id}/cancel",
        headers=headers,
    )

    assert response.status_code == 409


def test_dis07_rejects_repeated_cancel(distribution_client) -> None:
    client, test_session = distribution_client

    user_id, token = _register_test_user(
        client,
        "dis07_repeat@example.com",
    )
    _assign_administrator_role(test_session, user_id)

    headers = {"Authorization": f"Bearer {token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )
    stock_id = _create_stock(test_session)

    distribution = _create_distribution(
        client,
        headers,
        beneficiary_file_id,
        stock_id,
    )
    distribution_id = distribution["id_distribution"]

    first = client.post(
        f"/api/v1/distributions/{distribution_id}/cancel",
        headers=headers,
    )
    second = client.post(
        f"/api/v1/distributions/{distribution_id}/cancel",
        headers=headers,
    )

    assert first.status_code == 200
    assert second.status_code == 409


# ============================================================
# PERMISSIONS ET AUTHENTIFICATION
# ============================================================

def test_distributions_role_access(distribution_client) -> None:
    client, test_session = distribution_client

    admin_id, admin_token = _register_test_user(
        client,
        "dis_roles_admin@example.com",
    )
    _assign_administrator_role(test_session, admin_id)

    manager_id, manager_token = _register_test_user(
        client,
        "dis_roles_manager@example.com",
    )
    _assign_stock_manager_role(test_session, manager_id)

    volunteer_id, volunteer_token = _register_test_user(
        client,
        "dis_roles_volunteer@example.com",
    )
    _assign_volunteer_role(test_session, volunteer_id)

    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    manager_headers = {"Authorization": f"Bearer {manager_token}"}
    volunteer_headers = {"Authorization": f"Bearer {volunteer_token}"}

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        admin_id,
    )
    stock_id = _create_stock(test_session)

    payload = {
        "id_ben_file": str(beneficiary_file_id),
        "lines": [
            {
                "id_stock": str(stock_id),
                "quantity": "5",
            }
        ],
    }

    # Administrator : accès complet.
    created = client.post(
        "/api/v1/distributions",
        json=payload,
        headers=admin_headers,
    )
    assert created.status_code == 201

    # Stock_Manager : création, consultation et opérations.
    manager_created = client.post(
        "/api/v1/distributions",
        json=payload,
        headers=manager_headers,
    )
    assert manager_created.status_code == 201

    manager_list = client.get(
        "/api/v1/distributions",
        headers=manager_headers,
    )
    assert manager_list.status_code == 200

    # Volunteer : aucun accès aux opérations réservées au personnel.
    assert (
        client.get(
            "/api/v1/distributions",
            headers=volunteer_headers,
        ).status_code
        == 403
    )

    assert (
        client.post(
            "/api/v1/distributions",
            json=payload,
            headers=volunteer_headers,
        ).status_code
        == 403
    )

    # Supprime le cookie conservé par TestClient.
    # La requête suivante est donc réellement anonyme.
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/distributions")

    assert response.status_code == 401
