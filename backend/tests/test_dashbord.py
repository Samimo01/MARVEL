"""Tests du module dashboard (ADM-01, DSH-00 à DSH-05)."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import JSON, String, create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool
from sqlalchemy.types import TypeDecorator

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
from app.modules.campaigns.models import Campaign, Event
from app.modules.dashboard import service as dashboard_service
from app.modules.distributions.models import Distribution, DistributionLine
from app.modules.financial_donations.models import FinancialDon
from app.modules.natural_donations.models import (
    Collect,
    NaturalDon,
    NaturalDonItem,
    ObjectType,
)
from app.modules.notifications.models import Notification
from app.modules.requests.models import (
    BeneficiaryFile,
    HelpRequest,
    VolunteerRequest,
)
from app.modules.stock.models import Stock
from app.modules.treasury.models import Fund
from app.modules.volunteers.models import Mission, SignIn


class SQLiteArray(TypeDecorator):
    """Convertit ARRAY (PostgreSQL) en JSON pour SQLite."""

    impl = JSON
    cache_ok = True


# ============================================================
# FIXTURE
# ============================================================


@pytest.fixture()
def dashboard_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        "test-jwt-secret-for-tests-at-least-32-bytes",
    )
    monkeypatch.setattr(settings, "access_token_expire_minutes", 30 * 24 * 60)

    # ENUM PostgreSQL → String pour SQLite
    for col in (
        HelpRequest.__table__.c.status,
        VolunteerRequest.__table__.c.status,
        Campaign.__table__.c.status,
        Collect.__table__.c.status,
        NaturalDon.__table__.c.status,
        Mission.__table__.c.status,
        Distribution.__table__.c.status,
        BeneficiaryFile.__table__.c.status,
    ):
        monkeypatch.setattr(col, "type", String())
        monkeypatch.setattr(col, "server_default", None)

    # ARRAY → JSON pour SQLite
    monkeypatch.setattr(
        Mission.__table__.c.required_skills,
        "type",
        SQLiteArray(),
    )

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def register_sqlite_functions(dbapi_connection, _connection_record):
        dbapi_connection.create_function("gen_random_uuid", 0, lambda: uuid4().hex)

        def date_trunc_sqlite(fmt: str, value):
            if value is None:
                return None
            s = str(value)
            if fmt == "day":
                return s[:10] + " 00:00:00"
            if fmt == "month":
                return s[:7] + "-01 00:00:00"
            if fmt == "year":
                return s[:4] + "-01-01 00:00:00"
            return value

        dbapi_connection.create_function("date_trunc", 2, date_trunc_sqlite)

    test_tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        Notification.__table__,
        Campaign.__table__,
        Event.__table__,
        FinancialDon.__table__,
        ObjectType.__table__,
        NaturalDon.__table__,
        NaturalDonItem.__table__,
        Collect.__table__,
        Stock.__table__,
        HelpRequest.__table__,
        VolunteerRequest.__table__,
        BeneficiaryFile.__table__,
        Distribution.__table__,
        DistributionLine.__table__,
        Mission.__table__,
        SignIn.__table__,
        Fund.__table__,
    ]

    Base.metadata.create_all(engine, tables=test_tables)
    test_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    monkeypatch.setattr("app.main.SessionLocal", test_session)

    def override_get_db() -> Iterator[Session]:
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    dashboard_service.invalidate_cache()

    try:
        with TestClient(app) as client:
            yield client, test_session
    finally:
        app.dependency_overrides.clear()
        dashboard_service.invalidate_cache()
        Base.metadata.drop_all(engine, tables=test_tables)
        engine.dispose()


# ============================================================
# HELPERS
# ============================================================


def _register_user(client: TestClient, email: str) -> tuple[UUID, str]:
    response = client.post(
        "/api/v1/auth/register",
        data={
            "firstname": "Test",
            "lastname": "User",
            "email": email,
            "password": "a-very-strong-password",
            "tel": "0612345678",
        },
    )
    assert response.status_code == 201, response.text
    token = response.cookies.get(ACCESS_TOKEN_COOKIE)
    assert token
    return UUID(response.json()["id_user"]), token


def _assign_role(test_session, user_id: UUID, role_name: str) -> None:
    with test_session() as session:
        role = session.scalar(select(Role).where(Role.role_name == role_name))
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


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ============================================================
# ADM-01 : GET /admin/dashboard
# ============================================================


def test_adm01_empty_database(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "adm01_empty@example.com")
    _assign_role(test_session, user_id, "Administrator")

    response = client.get("/api/v1/admin/dashboard", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["financial_donations"]["total_amount"] == "0"
    assert data["financial_donations"]["count"] == 0
    assert len(data["financial_donations"]["daily"]) == 30
    assert len(data["financial_donations"]["monthly"]) == 6
    assert len(data["financial_donations"]["yearly"]) == 5
    assert data["natural_donations"]["declared_count"] == 0
    assert data["natural_donations"]["by_category"] == []
    assert data["campaigns"]["active_count"] == 0
    assert data["pending_actions"]["total"] == 0
    assert data["recent_activity"] == []


def test_adm01_financial_donations(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "adm01_fin@example.com")
    _assign_role(test_session, user_id, "Administrator")

    now = datetime.now(UTC)
    with test_session() as session:
        session.add_all(
            [
                FinancialDon(
                    id_don_f=uuid4(),
                    amount=Decimal("1000.00"),
                    status="Success",
                    paid_at=now,
                    created_at=now,
                    id_campaign=uuid4(),
                ),
                FinancialDon(
                    id_don_f=uuid4(),
                    amount=Decimal("500.00"),
                    status="Success",
                    paid_at=now - timedelta(days=5),
                    created_at=now - timedelta(days=5),
                    id_campaign=uuid4(),
                ),
                FinancialDon(
                    id_don_f=uuid4(),
                    amount=Decimal("200.00"),
                    status="Pending",
                    paid_at=None,
                    created_at=now,
                    id_campaign=uuid4(),
                ),
                FinancialDon(
                    id_don_f=uuid4(),
                    amount=Decimal("300.00"),
                    status="Failure",
                    paid_at=None,
                    created_at=now,
                    id_campaign=uuid4(),
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/admin/dashboard", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert Decimal(data["financial_donations"]["total_amount"]) == Decimal("1500.00")
    assert data["financial_donations"]["count"] == 2


def test_adm01_natural_donations_by_category(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "adm01_nat@example.com")
    _assign_role(test_session, user_id, "Administrator")

    now = datetime.now(UTC)
    with test_session() as session:
        obj_a = ObjectType(name="Riz")
        obj_b = ObjectType(name="Huile")
        session.add_all([obj_a, obj_b])
        session.flush()

        don = NaturalDon(
            id_don_n=uuid4(),
            id_user=user_id,
            status="In_Stock",
            created_at=now,
        )
        session.add(don)
        session.flush()

        session.add_all(
            [
                NaturalDonItem(
                    id_don_n=don.id_don_n,
                    id_nat=uuid4(),
                    id_object=obj_a.id_object,
                    received_quantity=Decimal("30.00"),
                ),
                NaturalDonItem(
                    id_don_n=don.id_don_n,
                    id_nat=uuid4(),
                    id_object=obj_b.id_object,
                    received_quantity=Decimal("10.00"),
                ),
                NaturalDonItem(
                    id_don_n=don.id_don_n,
                    id_nat=uuid4(),
                    id_object=obj_a.id_object,
                    received_quantity=None,
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/admin/dashboard", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["natural_donations"]["declared_count"] == 1
    cats = data["natural_donations"]["by_category"]
    assert len(cats) == 2
    assert cats[0]["name"] == "Riz"
    assert Decimal(cats[0]["quantity"]) == Decimal("30.00")
    assert cats[0]["percentage"] == 75.0
    assert cats[1]["name"] == "Huile"
    assert cats[1]["percentage"] == 25.0


def test_adm01_pending_actions(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "adm01_pending@example.com")
    _assign_role(test_session, user_id, "Administrator")

    now = datetime.now(UTC)
    with test_session() as session:
        session.add_all(
            [
                HelpRequest(
                    id_help_req=uuid4(),
                    id_user_request=user_id,
                    status="Submissive",
                    request_at=now,
                ),
                HelpRequest(
                    id_help_req=uuid4(),
                    id_user_request=user_id,
                    status="Accept",
                    request_at=now,
                ),
                VolunteerRequest(
                    id_volunt_req=uuid4(),
                    id_user_request=user_id,
                    status="In_progress",
                    request_at=now,
                ),
                NaturalDon(
                    id_don_n=uuid4(),
                    id_user=user_id,
                    status="Declare",
                    created_at=now,
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/admin/dashboard", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    pending = data["pending_actions"]
    assert pending["help_requests"] == 1
    assert pending["volunteer_requests"] == 1
    assert pending["natural_donations_to_validate"] == 1
    assert pending["total"] == 3


def test_adm01_forbidden_for_non_admin(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "adm01_regular@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get("/api/v1/admin/dashboard", headers=_auth(token))

    assert response.status_code == 403


def test_adm01_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/admin/dashboard")

    assert response.status_code == 401


# ============================================================
# DSH-00 : GET /dashboard/me
# ============================================================


def test_dsh00_admin_sees_all_dashboards(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh00_admin@example.com")
    _assign_role(test_session, user_id, "Administrator")

    response = client.get("/api/v1/dashboard/me", headers=_auth(token))

    assert response.status_code == 200, response.text
    available = response.json()["available"]
    assert set(available) == {
        "beneficiary",
        "volunteer",
        "stock_manager",
        "collection_manager",
        "treasurer",
        "admin",
    }


def test_dsh00_volunteer_only(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh00_vol@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get("/api/v1/dashboard/me", headers=_auth(token))

    assert response.status_code == 200, response.text
    assert response.json()["available"] == ["volunteer"]


def test_dsh00_multiple_roles(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh00_multi@example.com")
    _assign_role(test_session, user_id, "Volunteer")
    _assign_role(test_session, user_id, "Beneficiary")

    response = client.get("/api/v1/dashboard/me", headers=_auth(token))

    assert response.status_code == 200, response.text
    assert set(response.json()["available"]) == {"volunteer", "beneficiary"}


def test_dsh00_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/dashboard/me")

    assert response.status_code == 401


# ============================================================
# DSH-01 : GET /dashboard/stock-manager
# ============================================================


def test_dsh01_empty_database(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh01_empty@example.com")
    _assign_role(test_session, user_id, "Stock_Manager")

    response = client.get("/api/v1/dashboard/stock-manager", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["stock"]["total_items"] == 0
    assert data["stock"]["out_of_stock_count"] == 0
    assert data["stock"]["below_limit_count"] == 0
    assert data["stock"]["critical"] == []
    assert data["natural_donations"]["by_status"]["Declare"] == 0
    assert data["collects"]["upcoming"] == []
    assert data["distributions"]["next_7_days"] == []


def test_dsh01_with_stock_data(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh01_stock@example.com")
    _assign_role(test_session, user_id, "Stock_Manager")

    with test_session() as session:
        session.add_all(
            [
                Stock(
                    id_stock=uuid4(),
                    title="Riz",
                    available_quantity=Decimal("0"),
                    limit_alert=Decimal("10"),
                ),
                Stock(
                    id_stock=uuid4(),
                    title="Huile",
                    available_quantity=Decimal("5"),
                    limit_alert=Decimal("10"),
                ),
                Stock(
                    id_stock=uuid4(),
                    title="Sucre",
                    available_quantity=Decimal("100"),
                    limit_alert=Decimal("10"),
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/dashboard/stock-manager", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["stock"]["total_items"] == 3
    assert data["stock"]["out_of_stock_count"] == 1
    assert data["stock"]["below_limit_count"] == 2
    assert len(data["stock"]["critical"]) == 3
    assert data["stock"]["critical"][0]["title"] == "Riz"


def test_dsh01_forbidden_for_volunteer(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh01_vol@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get("/api/v1/dashboard/stock-manager", headers=_auth(token))

    assert response.status_code == 403


def test_dsh01_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/dashboard/stock-manager")

    assert response.status_code == 401


# ============================================================
# DSH-02 : GET /dashboard/collection-manager
# ============================================================


def test_dsh02_empty_database(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh02_empty@example.com")
    _assign_role(test_session, user_id, "Collection_Manager")

    response = client.get("/api/v1/dashboard/collection-manager", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["requests"]["to_process_total"] == 0
    assert data["requests"]["oldest_pending_at"] is None
    assert data["beneficiary_files"]["new_count"] == 0
    assert data["campaigns"]["active"] == []
    assert data["events"]["upcoming"] == []
    assert data["missions"]["next"] == []
    assert data["volunteers"]["active_count"] == 0
    assert data["collects"]["upcoming_count"] == 0


def test_dsh02_with_data(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh02_data@example.com")
    _assign_role(test_session, user_id, "Collection_Manager")

    now = datetime.now(UTC)
    with test_session() as session:
        session.add_all(
            [
                HelpRequest(
                    id_help_req=uuid4(),
                    id_user_request=user_id,
                    status="Submissive",
                    request_at=now,
                ),
                HelpRequest(
                    id_help_req=uuid4(),
                    id_user_request=user_id,
                    status="In_progress",
                    request_at=now - timedelta(days=1),
                ),
                VolunteerRequest(
                    id_volunt_req=uuid4(),
                    id_user_request=user_id,
                    status="Accept",
                    request_at=now,
                    reply_at=now,
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/dashboard/collection-manager", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["requests"]["to_process_total"] == 2
    assert data["requests"]["help"]["by_status"]["Submissive"] == 1
    assert data["requests"]["volunteer"]["by_status"]["Accept"] == 1


def test_dsh02_forbidden_for_volunteer(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh02_vol@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get("/api/v1/dashboard/collection-manager", headers=_auth(token))

    assert response.status_code == 403


def test_dsh02_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/dashboard/collection-manager")

    assert response.status_code == 401


# ============================================================
# DSH-03 : GET /dashboard/treasurer
# ============================================================


def test_dsh03_empty_database(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh03_empty@example.com")
    _assign_role(test_session, user_id, "Treasurer")

    response = client.get("/api/v1/dashboard/treasurer", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert Decimal(data["donations"]["total_amount"]) == Decimal("0")
    assert data["donations"]["count"] == 0
    assert len(data["donations"]["monthly"]) == 12
    assert len(data["expenses"]["monthly"]) == 12
    assert Decimal(data["expenses"]["total"]) == Decimal("0")
    assert Decimal(data["balance"]["global"]) == Decimal("0")
    assert data["campaigns"]["balances"] == []
    assert data["events"]["expenses"] == []


def test_dsh03_with_donations(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh03_data@example.com")
    _assign_role(test_session, user_id, "Treasurer")

    now = datetime.now(UTC)
    with test_session() as session:
        session.add_all(
            [
                FinancialDon(
                    id_don_f=uuid4(),
                    amount=Decimal("1000.00"),
                    status="Success",
                    paid_at=now,
                    created_at=now,
                    id_user=user_id,
                    id_campaign=uuid4(),
                ),
                FinancialDon(
                    id_don_f=uuid4(),
                    amount=Decimal("500.00"),
                    status="Success",
                    paid_at=now - timedelta(days=10),
                    created_at=now - timedelta(days=10),
                    id_user=user_id,
                    id_campaign=uuid4(),
                ),
                FinancialDon(
                    id_don_f=uuid4(),
                    amount=Decimal("200.00"),
                    status="Pending",
                    paid_at=None,
                    created_at=now,
                    id_user=user_id,
                    id_campaign=uuid4(),
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/dashboard/treasurer", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert Decimal(data["donations"]["total_amount"]) == Decimal("1500.00")
    assert data["donations"]["count"] == 2
    assert data["donations"]["pending"]["count"] == 1
    assert Decimal(data["donations"]["pending"]["amount"]) == Decimal("200.00")


def test_dsh03_forbidden_for_volunteer(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh03_vol@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get("/api/v1/dashboard/treasurer", headers=_auth(token))

    assert response.status_code == 403


def test_dsh03_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/dashboard/treasurer")

    assert response.status_code == 401


# ============================================================
# DSH-04 : GET /dashboard/beneficiary
# ============================================================


def test_dsh04_empty_for_new_beneficiary(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh04_empty@example.com")
    _assign_role(test_session, user_id, "Beneficiary")

    response = client.get("/api/v1/dashboard/beneficiary", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["help_requests"]["total"] == 0
    assert data["help_requests"]["latest"] is None
    assert data["help_requests"]["action_required"] == []
    assert data["beneficiary_file"]["exists"] is False
    assert data["beneficiary_file"]["id_ben_file"] is None
    assert data["distributions"]["next"] is None
    assert data["distributions"]["to_confirm"] == []
    assert data["distributions"]["history"] == []


def test_dsh04_with_requests_and_file(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh04_data@example.com")
    _assign_role(test_session, user_id, "Beneficiary")

    now = datetime.now(UTC)
    with test_session() as session:
        hr = HelpRequest(
            id_help_req=uuid4(),
            id_user_request=user_id,
            help_request_type="individual",
            status="Accept",
            request_at=now,
            reply_at=now,
        )
        session.add(hr)
        session.flush()

        bf = BeneficiaryFile(
            id_ben_file=uuid4(),
            id_help_req=hr.id_help_req,
            status="activated",
            created_at=now,
        )
        session.add(bf)
        session.flush()

        stock = Stock(
            id_stock=uuid4(),
            title="Riz",
            available_quantity=Decimal("50"),
        )
        session.add(stock)
        session.flush()

        dist = Distribution(
            id_distribution=uuid4(),
            id_ben_file=bf.id_ben_file,
            status="Planned",
            created_at=now + timedelta(days=2),
        )
        session.add(dist)
        session.flush()

        session.add(
            DistributionLine(
                id_distribution=dist.id_distribution,
                id_distribution_line=uuid4(),
                quantity=Decimal("5.00"),
                id_stock=stock.id_stock,
            )
        )
        session.commit()

    response = client.get("/api/v1/dashboard/beneficiary", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["help_requests"]["total"] == 1
    assert data["help_requests"]["by_status"]["Accept"] == 1
    assert data["help_requests"]["latest"]["id_help_req"] == str(hr.id_help_req)
    assert data["beneficiary_file"]["exists"] is True
    assert data["beneficiary_file"]["id_ben_file"] == str(bf.id_ben_file)
    assert data["distributions"]["by_status"]["Planned"] == 1
    assert data["distributions"]["next"]["id_distrib"] == str(dist.id_distribution)


def test_dsh04_isolation_between_users(dashboard_client) -> None:
    """Un bénéficiaire ne voit jamais les demandes d'un autre."""
    client, test_session = dashboard_client

    user_a, token_a = _register_user(client, "dsh04_a@example.com")
    _assign_role(test_session, user_a, "Beneficiary")

    user_b, token_b = _register_user(client, "dsh04_b@example.com")
    _assign_role(test_session, user_b, "Beneficiary")

    now = datetime.now(UTC)
    with test_session() as session:
        session.add(
            HelpRequest(
                id_help_req=uuid4(),
                id_user_request=user_a,
                help_request_type="individual",
                status="Submissive",
                request_at=now,
            )
        )
        session.add(
            HelpRequest(
                id_help_req=uuid4(),
                id_user_request=user_b,
                help_request_type="individual",
                status="Accept",
                request_at=now,
            )
        )
        session.commit()

    resp_a = client.get("/api/v1/dashboard/beneficiary", headers=_auth(token_a))
    resp_b = client.get("/api/v1/dashboard/beneficiary", headers=_auth(token_b))

    assert resp_a.status_code == 200
    assert resp_b.status_code == 200
    assert resp_a.json()["help_requests"]["total"] == 1
    assert resp_a.json()["help_requests"]["by_status"]["Submissive"] == 1
    assert resp_b.json()["help_requests"]["total"] == 1
    assert resp_b.json()["help_requests"]["by_status"]["Accept"] == 1


def test_dsh04_forbidden_for_volunteer(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh04_vol@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get("/api/v1/dashboard/beneficiary", headers=_auth(token))

    assert response.status_code == 403


def test_dsh04_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/dashboard/beneficiary")

    assert response.status_code == 401


# ============================================================
# DSH-05 : GET /dashboard/volunteer
# ============================================================


def test_dsh05_empty_for_new_volunteer(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh05_empty@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get("/api/v1/dashboard/volunteer", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["my_missions"]["upcoming"] == []
    assert data["my_missions"]["pending_sign_ins_count"] == 0
    assert data["my_missions"]["canceled_sign_ins_count"] == 0
    assert data["my_missions"]["completed_count"] == 0
    assert Decimal(data["my_missions"]["estimated_hours"]) == Decimal("0")
    assert data["available_missions"]["count"] == 0
    assert data["upcoming_events"] == []
    assert data["recently_canceled_missions"] == []


def test_dsh05_with_validated_mission(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh05_data@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    now = datetime.now(UTC)
    with test_session() as session:
        mission = Mission(
            id_mission=uuid4(),
            title="Mission Test",
            start_at=now + timedelta(days=1),
            finish_at=now + timedelta(days=1, hours=3),
            seat_number=5,
            status="Publish",
            required_skills=["First aid"],
        )
        session.add(mission)
        session.flush()

        session.add(
            SignIn(
                id_user=user_id,
                id_mission=mission.id_mission,
                is_validated=True,
                is_canceled=False,
            )
        )
        session.commit()

    response = client.get("/api/v1/dashboard/volunteer", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    assert len(data["my_missions"]["upcoming"]) == 1
    assert data["my_missions"]["upcoming"][0]["title"] == "Mission Test"


def test_dsh05_available_missions_excludes_my_sign_ins(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh05_avail@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    now = datetime.now(UTC)
    with test_session() as session:
        m1 = Mission(
            id_mission=uuid4(),
            title="Mission avec sign-in",
            start_at=now + timedelta(days=1),
            seat_number=5,
            status="Publish",
            required_skills=[],
        )
        m2 = Mission(
            id_mission=uuid4(),
            title="Mission disponible",
            start_at=now + timedelta(days=2),
            seat_number=5,
            status="Publish",
            required_skills=[],
        )
        session.add_all([m1, m2])
        session.flush()

        session.add(
            SignIn(
                id_user=user_id,
                id_mission=m1.id_mission,
                is_validated=False,
                is_canceled=False,
            )
        )
        session.commit()

    response = client.get("/api/v1/dashboard/volunteer", headers=_auth(token))

    assert response.status_code == 200, response.text
    data = response.json()
    available = data["available_missions"]["next"]
    assert len(available) == 1
    assert available[0]["title"] == "Mission disponible"


def test_dsh05_isolation_between_users(dashboard_client) -> None:
    """Un bénévole ne voit jamais les missions d'un autre."""
    client, test_session = dashboard_client

    user_a, token_a = _register_user(client, "dsh05_a@example.com")
    _assign_role(test_session, user_a, "Volunteer")

    user_b, token_b = _register_user(client, "dsh05_b@example.com")
    _assign_role(test_session, user_b, "Volunteer")

    now = datetime.now(UTC)
    with test_session() as session:
        m = Mission(
            id_mission=uuid4(),
            title="Mission partagée",
            start_at=now + timedelta(days=1),
            seat_number=5,
            status="Publish",
            required_skills=[],
        )
        session.add(m)
        session.flush()

        session.add(
            SignIn(
                id_user=user_a,
                id_mission=m.id_mission,
                is_validated=True,
                is_canceled=False,
            )
        )
        session.commit()

    resp_a = client.get("/api/v1/dashboard/volunteer", headers=_auth(token_a))
    resp_b = client.get("/api/v1/dashboard/volunteer", headers=_auth(token_b))

    assert resp_a.status_code == 200
    assert resp_b.status_code == 200
    assert len(resp_a.json()["my_missions"]["upcoming"]) == 1
    assert resp_b.json()["my_missions"]["upcoming"] == []


def test_dsh05_forbidden_for_beneficiary(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "dsh05_ben@example.com")
    _assign_role(test_session, user_id, "Beneficiary")

    response = client.get("/api/v1/dashboard/volunteer", headers=_auth(token))

    assert response.status_code == 403


def test_dsh05_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/dashboard/volunteer")

    assert response.status_code == 401
