"""Tests du module beneficiary files (BEN-01 à BEN-06)."""

from collections.abc import Iterator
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
from app.modules.requests.models import BeneficiaryFile, HelpRequest
from app.modules.stock.models import Stock


# ============================================================
# FIXTURE
# ============================================================


@pytest.fixture()
def beneficiary_file_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    """Crée une base SQLite isolée pour les tests des dossiers bénéficiaires."""

    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        "test-jwt-secret-for-tests-at-least-32-bytes",
    )
    monkeypatch.setattr(settings, "access_token_expire_minutes", 30 * 24 * 60)
    monkeypatch.setattr(settings, "auth_cookie_secure", False)

    # Remplacement des ENUM PostgreSQL pour SQLite.
    for model in (BeneficiaryFile, HelpRequest, Distribution):
        monkeypatch.setattr(
            model.__table__.c.status,
            "type",
            String(),
        )
        monkeypatch.setattr(
            model.__table__.c.status,
            "server_default",
            None,
        )

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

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


def _assign_role(
    test_session: sessionmaker[Session],
    user_id: UUID,
    role_name: str,
) -> None:
    with test_session() as session:
        role = session.scalar(
            select(Role).where(Role.role_name == role_name)
        )

        if role is None:
            role = Role(role_name=role_name)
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
    test_session: sessionmaker[Session],
    user_id: UUID,
    *,
    case_status: str = "activated",
) -> UUID:
    """Crée une demande d'aide et le dossier bénéficiaire associé."""

    with test_session() as session:
        help_request = HelpRequest(id_user_request=user_id)
        session.add(help_request)
        session.flush()

        beneficiary_file = BeneficiaryFile(
            id_help_req=help_request.id_help_req,
            status=case_status,
        )
        session.add(beneficiary_file)
        session.commit()

        return beneficiary_file.id_ben_file


def _create_distribution(
    test_session: sessionmaker[Session],
    beneficiary_file_id: UUID,
    user_id: UUID,
) -> UUID:
    with test_session() as session:
        distribution = Distribution(
            id_ben_file=beneficiary_file_id,
            created_by=user_id,
            status="Planned",
        )
        session.add(distribution)
        session.commit()

        return distribution.id_distribution


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# ============================================================
# BEN-01 : LISTE DES DOSSIERS
# ============================================================


def test_ben01_list_beneficiary_files(beneficiary_file_client) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben01_list@example.com",
    )
    _assign_role(test_session, user_id, "Collection_Manager")

    first_id = _create_beneficiary_file(test_session, user_id)
    second_id = _create_beneficiary_file(
        test_session,
        user_id,
        case_status="Suspended",
    )

    response = client.get(
        "/api/v1/beneficiary-files",
        headers=_headers(token),
    )

    assert response.status_code == 200, response.text

    data = response.json()
    assert data["total"] == 2
    assert len(data["items"]) == 2

    returned_ids = {item["id_ben_file"] for item in data["items"]}
    assert str(first_id) in returned_ids
    assert str(second_id) in returned_ids


def test_ben01_filter_by_status(beneficiary_file_client) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben01_filter@example.com",
    )
    _assign_role(test_session, user_id, "Administrator")

    _create_beneficiary_file(test_session, user_id)
    _create_beneficiary_file(
        test_session,
        user_id,
        case_status="Suspended",
    )

    response = client.get(
        "/api/v1/beneficiary-files?status=Suspended",
        headers=_headers(token),
    )

    assert response.status_code == 200, response.text
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["status"] == "Suspended"


# ============================================================
# BEN-02 : DÉTAIL D'UN DOSSIER
# ============================================================


def test_ben02_get_beneficiary_file_detail(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben02_detail@example.com",
    )
    _assign_role(test_session, user_id, "Stock_Manager")

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )

    response = client.get(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}",
        headers=_headers(token),
    )

    assert response.status_code == 200, response.text

    data = response.json()
    assert data["id_ben_file"] == str(beneficiary_file_id)
    assert data["beneficiary"]["id_user"] == str(user_id)
    assert data["origin_request"]["id_help_req"]


def test_ben02_returns_404_for_unknown_file(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben02_missing@example.com",
    )
    _assign_role(test_session, user_id, "Administrator")

    response = client.get(
        f"/api/v1/beneficiary-files/{uuid4()}",
        headers=_headers(token),
    )

    assert response.status_code == 404


# ============================================================
# BEN-03 : DOSSIER DU BÉNÉFICIAIRE CONNECTÉ
# ============================================================


def test_ben03_user_only_receives_own_beneficiary_file(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    first_user_id, first_token = _register_test_user(
        client,
        "ben03_first@example.com",
    )
    second_user_id, _ = _register_test_user(
        client,
        "ben03_second@example.com",
    )

    first_file_id = _create_beneficiary_file(
        test_session,
        first_user_id,
    )
    second_file_id = _create_beneficiary_file(
        test_session,
        second_user_id,
    )

    response = client.get(
        "/api/v1/beneficiary-files/me",
        headers=_headers(first_token),
    )

    assert response.status_code == 200, response.text

    data = response.json()
    assert data["id_ben_file"] == str(first_file_id)
    assert data["beneficiary"]["id_user"] == str(first_user_id)
    assert data["id_ben_file"] != str(second_file_id)


def test_ben03_returns_404_when_user_has_no_file(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben03_empty@example.com",
    )

    response = client.get(
        "/api/v1/beneficiary-files/me",
        headers=_headers(token),
    )

    assert response.status_code == 404


# ============================================================
# BEN-04 : MODIFICATION DU STATUT
# ============================================================


def test_ben04_suspend_and_reactivate_file(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben04_status@example.com",
    )
    _assign_role(test_session, user_id, "Collection_Manager")

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )

    suspended = client.patch(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/status",
        json={"status": "Suspended"},
        headers=_headers(token),
    )

    assert suspended.status_code == 200, suspended.text
    assert suspended.json()["status"] == "Suspended"

    activated = client.patch(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/status",
        json={"status": "activated"},
        headers=_headers(token),
    )

    assert activated.status_code == 200, activated.text
    assert activated.json()["status"] == "activated"


def test_ben04_rejects_status_change_after_closure(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben04_closed@example.com",
    )
    _assign_role(test_session, user_id, "Administrator")

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
        case_status="Closed",
    )

    response = client.patch(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/status",
        json={"status": "activated"},
        headers=_headers(token),
    )

    assert response.status_code == 409


# ============================================================
# BEN-05 : CLÔTURE DÉFINITIVE
# ============================================================


def test_ben05_close_beneficiary_file(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben05_close@example.com",
    )
    _assign_role(test_session, user_id, "Collection_Manager")

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )

    response = client.post(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/close",
        headers=_headers(token),
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "Closed"

    with test_session() as session:
        beneficiary_file = session.get(
            BeneficiaryFile,
            beneficiary_file_id,
        )
        assert beneficiary_file is not None
        assert beneficiary_file.status == "Closed"


def test_ben05_closure_is_irreversible(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben05_irreversible@example.com",
    )
    _assign_role(test_session, user_id, "Administrator")

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )

    first_close = client.post(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/close",
        headers=_headers(token),
    )
    assert first_close.status_code == 200

    second_close = client.post(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/close",
        headers=_headers(token),
    )
    assert second_close.status_code == 409

    reactivate = client.patch(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/status",
        json={"status": "activated"},
        headers=_headers(token),
    )
    assert reactivate.status_code == 409


# ============================================================
# BEN-06 : HISTORIQUE DES DISTRIBUTIONS
# ============================================================


def test_ben06_get_beneficiary_distributions(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben06_history@example.com",
    )
    _assign_role(test_session, user_id, "Stock_Manager")

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        user_id,
    )

    first_id = _create_distribution(
        test_session,
        beneficiary_file_id,
        user_id,
    )
    second_id = _create_distribution(
        test_session,
        beneficiary_file_id,
        user_id,
    )

    response = client.get(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/distributions",
        headers=_headers(token),
    )

    assert response.status_code == 200, response.text

    data = response.json()
    assert len(data) == 2

    returned_ids = {item["id_distribution"] for item in data}
    assert str(first_id) in returned_ids
    assert str(second_id) in returned_ids


def test_ben06_returns_404_for_unknown_beneficiary_file(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    user_id, token = _register_test_user(
        client,
        "ben06_missing@example.com",
    )
    _assign_role(test_session, user_id, "Stock_Manager")

    response = client.get(
        f"/api/v1/beneficiary-files/{uuid4()}/distributions",
        headers=_headers(token),
    )

    assert response.status_code == 404


# ============================================================
# PERMISSIONS ET AUTHENTIFICATION
# ============================================================


def test_beneficiary_file_role_permissions(
    beneficiary_file_client,
) -> None:
    client, test_session = beneficiary_file_client

    volunteer_id, volunteer_token = _register_test_user(
        client,
        "ben_permissions_volunteer@example.com",
    )
    _assign_role(test_session, volunteer_id, "Volunteer")

    stock_manager_id, stock_manager_token = _register_test_user(
        client,
        "ben_permissions_stock@example.com",
    )
    _assign_role(test_session, stock_manager_id, "Stock_Manager")

    beneficiary_file_id = _create_beneficiary_file(
        test_session,
        stock_manager_id,
    )

    # Un bénévole ne peut pas consulter la liste.
    denied_list = client.get(
        "/api/v1/beneficiary-files",
        headers=_headers(volunteer_token),
    )
    assert denied_list.status_code == 403

    # Un Stock_Manager peut consulter le dossier.
    allowed_detail = client.get(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}",
        headers=_headers(stock_manager_token),
    )
    assert allowed_detail.status_code == 200

    # Un Stock_Manager ne peut pas modifier le statut.
    denied_update = client.patch(
        f"/api/v1/beneficiary-files/{beneficiary_file_id}/status",
        json={"status": "Suspended"},
        headers=_headers(stock_manager_token),
    )
    assert denied_update.status_code == 403
