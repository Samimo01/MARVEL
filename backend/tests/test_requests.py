"""Tests de la soumission d'une demande de bénévolat : REQ-01."""

from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import String, create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.modules.auth.cookies import ACCESS_TOKEN_COOKIE
from app.modules.auth.models import RefreshToken, RevokedToken, Role, RoleAssignment, User
from app.modules.requests.models import HelpRequest, VolunteerRequest


@pytest.fixture()
def request_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        "test-jwt-secret-for-tests-at-least-32-bytes",
    )
    monkeypatch.setattr(settings, "access_token_expire_minutes", 15)
    monkeypatch.setattr(settings, "refresh_token_expire_days", 30)
    monkeypatch.setattr(settings, "auth_cookie_secure", False)
    monkeypatch.setattr(VolunteerRequest.__table__.c.status, "type", String())
    monkeypatch.setattr(VolunteerRequest.__table__.c.status, "server_default", None)
    monkeypatch.setattr(HelpRequest.__table__.c.status, "type", String())
    monkeypatch.setattr(HelpRequest.__table__.c.status, "server_default", None)

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    request_tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        VolunteerRequest.__table__,
        HelpRequest.__table__,
    ]
    Base.metadata.create_all(engine, tables=request_tables)
    test_session = sessionmaker(bind=engine, autoflush=False)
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
        Base.metadata.drop_all(engine, tables=request_tables)
        engine.dispose()


def register_user(client: TestClient, email: str) -> tuple[UUID, str]:
    response = client.post(
        "/api/v1/auth/register",
        data={
            "firstname": "Test",
            "lastname": "Volunteer",
            "email": email,
            "password": "a-very-strong-password",
            "tel": "0612345678",
        },
    )
    assert response.status_code == 201, response.text
    token = response.cookies.get(ACCESS_TOKEN_COOKIE)
    assert token
    return UUID(response.json()["id_user"]), token


def test_submit_volunteer_request_for_authenticated_user(request_client):
    client, test_session = request_client
    user_id, token = register_user(client, "volunteer-request@example.com")
    payload = {
        "availability": "Week-ends",
        "skills": "Organisation, logistique",
        "motivations": "Aider les personnes dans le besoin.",
    }

    response = client.post(
        "/api/v1/requests/volunteer",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["id_volunt_req"]
    assert body["availability"] == payload["availability"]
    assert body["skills"] == payload["skills"]
    assert body["motivations"] == payload["motivations"]
    assert body["status"] == "Submissive"
    assert body["id_user_request"] == str(user_id)
    assert body["request_at"]

    with test_session() as session:
        saved_request = session.get(VolunteerRequest, UUID(body["id_volunt_req"]))
        assert saved_request is not None
        assert saved_request.id_user_request == user_id
        assert saved_request.status == "Submissive"


def test_submit_volunteer_request_requires_authentication(request_client):
    client, _ = request_client

    response = client.post(
        "/api/v1/requests/volunteer",
        json={
            "availability": "Week-ends",
            "skills": "Organisation",
            "motivations": "Aider.",
        },
    )

    assert response.status_code == 401


def test_submit_individual_help_request_for_authenticated_user(request_client):
    client, test_session = request_client
    user_id, token = register_user(client, "individual-help-request@example.com")
    payload = {
        "nature_need": "Aide alimentaire",
        "address": "10 rue des Fleurs",
        "number_of_people": 4,
        "household_composition": "Deux adultes et deux enfants",
        "employment_status": "Sans emploi",
        "income": 1200.50,
    }

    response = client.post(
        "/api/v1/requests/help/individual",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["id_help_req"]
    assert body["nature_need"] == payload["nature_need"]
    assert body["address"] == payload["address"]
    assert body["number_of_people"] == payload["number_of_people"]
    assert body["household_composition"] == payload["household_composition"]
    assert body["employment_status"] == payload["employment_status"]
    assert float(body["income"]) == payload["income"]
    assert body["help_request_type"] == "individual"
    assert body["status"] == "Submissive"
    assert body["id_user_request"] == str(user_id)

    with test_session() as session:
        saved_request = session.get(HelpRequest, UUID(body["id_help_req"]))
        assert saved_request is not None
        assert saved_request.id_user_request == user_id
        assert saved_request.help_request_type == "individual"
        assert saved_request.status == "Submissive"


def test_submit_individual_help_request_requires_authentication(request_client):
    client, _ = request_client

    response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
    )

    assert response.status_code == 401


def test_submit_association_help_request_for_authenticated_user(request_client):
    client, test_session = request_client
    user_id, token = register_user(client, "association-help-request@example.com")
    payload = {
        "denomination": "Association Solidarité",
        "registration_number": "W751234567",
        "representative_name": "Samira Benali",
        "representative_role": "Présidente",
        "public_support": "Familles en situation de précarité",
    }

    response = client.post(
        "/api/v1/requests/help/association",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["id_help_req"]
    assert body["denomination"] == payload["denomination"]
    assert body["registration_number"] == payload["registration_number"]
    assert body["representative_name"] == payload["representative_name"]
    assert body["representative_role"] == payload["representative_role"]
    assert body["public_support"] == payload["public_support"]
    assert body["help_request_type"] == "association"
    assert body["status"] == "Submissive"
    assert body["id_user_request"] == str(user_id)

    with test_session() as session:
        saved_request = session.get(HelpRequest, UUID(body["id_help_req"]))
        assert saved_request is not None
        assert saved_request.id_user_request == user_id
        assert saved_request.help_request_type == "association"
        assert saved_request.status == "Submissive"


def test_submit_association_help_request_requires_authentication(request_client):
    client, _ = request_client

    response = client.post(
        "/api/v1/requests/help/association",
        json={"denomination": "Association Solidarité"},
    )

    assert response.status_code == 401
