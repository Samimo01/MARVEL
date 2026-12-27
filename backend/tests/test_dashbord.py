"""Tests du module dashboard (ADM-01)."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import JSON, String, create_engine, event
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
from app.modules.campaigns.models import Campaign
from app.modules.dashboard import service as dashboard_service
from app.modules.financial_donations.models import FinancialDon
from app.modules.natural_donations.models import (
    Collect,
    NaturalDon,
    NaturalDonItem,
    ObjectType,
)
from app.modules.requests.models import HelpRequest, VolunteerRequest
from app.modules.volunteers.models import Mission, SignIn


class SQLiteArray(TypeDecorator):
    """Convertit ARRAY (PostgreSQL) en JSON pour SQLite."""

    impl = JSON
    cache_ok = True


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
    ):
        monkeypatch.setattr(col, "type", String())
        monkeypatch.setattr(col, "server_default", None)

    # ⬇️ ARRAY → JSON pour SQLite (Mission.required_skills)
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
    def register_sqlite_functions(dbapi_connection, connection_record):
        dbapi_connection.create_function("gen_random_uuid", 0, lambda: uuid4().hex)

        # ⬇️ Émule date_trunc('day'|'month'|'year', timestamp) pour SQLite
        def date_trunc_sqlite(fmt: str, value):
            if value is None:
                return None
            # value peut être une string ISO ou un objet datetime
            s = str(value)
            if fmt == "day":
                return s[:10] + " 00:00:00"  # YYYY-MM-DD 00:00:00
            if fmt == "month":
                return s[:7] + "-01 00:00:00"  # YYYY-MM-01 00:00:00
            if fmt == "year":
                return s[:4] + "-01-01 00:00:00"  # YYYY-01-01 00:00:00
            return value

        dbapi_connection.create_function("date_trunc", 2, date_trunc_sqlite)

    test_tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        Campaign.__table__,
        FinancialDon.__table__,
        ObjectType.__table__,
        NaturalDon.__table__,
        NaturalDonItem.__table__,
        Collect.__table__,
        HelpRequest.__table__,
        VolunteerRequest.__table__,
        Mission.__table__,
        SignIn.__table__,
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
        role = session.scalar(
            __import__("sqlalchemy").select(Role).where(Role.role_name == role_name)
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


# ============================================================
# Tests base vide
# ============================================================


def test_dashboard_empty_database(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "admin_empty@example.com")
    _assign_role(test_session, user_id, "Administrator")

    response = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["financial_donations"]["total_amount"] == "0"
    assert data["financial_donations"]["count"] == 0
    assert len(data["financial_donations"]["daily"]) == 30
    assert len(data["financial_donations"]["monthly"]) == 6
    assert len(data["financial_donations"]["yearly"]) == 5
    assert all(x["amount"] == "0" for x in data["financial_donations"]["daily"])
    assert all(x["amount"] == "0" for x in data["financial_donations"]["monthly"])
    assert all(x["amount"] == "0" for x in data["financial_donations"]["yearly"])
    assert data["natural_donations"]["declared_count"] == 0
    assert data["natural_donations"]["by_category"] == []
    assert data["campaigns"]["active_count"] == 0
    assert data["pending_actions"]["total"] == 0
    assert data["recent_activity"] == []


# ============================================================
# Tests avec données
# ============================================================


def test_dashboard_financial_donations(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "admin_fin@example.com")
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

    response = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert Decimal(data["financial_donations"]["total_amount"]) == Decimal("1500.00")
    assert data["financial_donations"]["count"] == 2
    daily = data["financial_donations"]["daily"]
    assert len(daily) == 30
    today_str = now.strftime("%Y-%m-%d")
    today_entry = next(x for x in daily if x["date"] == today_str)
    assert Decimal(today_entry["amount"]) == Decimal("1000.00")


def test_dashboard_natural_donations_by_category(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "admin_nat@example.com")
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

    response = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )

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


def test_dashboard_pending_actions(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "admin_pending@example.com")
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

    response = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200, response.text
    data = response.json()
    pending = data["pending_actions"]
    assert pending["help_requests"] == 1
    assert pending["volunteer_requests"] == 1
    assert pending["natural_donations_to_validate"] == 1
    assert pending["total"] == 3


# ============================================================
# Permissions
# ============================================================


def test_dashboard_forbidden_for_non_admin(dashboard_client) -> None:
    client, test_session = dashboard_client

    user_id, token = _register_user(client, "regular@example.com")
    _assign_role(test_session, user_id, "Volunteer")

    response = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_dashboard_requires_authentication(dashboard_client) -> None:
    client, _ = dashboard_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/admin/dashboard")

    assert response.status_code == 401
