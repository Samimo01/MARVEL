"""Tests des demandes : REQ-01 à REQ-04."""

from collections.abc import Iterator
from unittest.mock import patch
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import String, create_engine, event, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.modules.auth.cookies import ACCESS_TOKEN_COOKIE
from app.modules.auth.models import RefreshToken, RevokedToken, Role, RoleAssignment, User
from app.modules.notifications.models import Notification
from app.modules.requests.models import (
    BeneficiaryFile,
    HelpRequest,
    SupportingDocument,
    VolunteerRequest,
)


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
    monkeypatch.setattr(BeneficiaryFile.__table__.c.status, "type", String())
    monkeypatch.setattr(BeneficiaryFile.__table__.c.status, "server_default", None)

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def register_sqlite_functions(dbapi_connection, _connection_record):
        dbapi_connection.create_function(
            "gen_random_uuid",
            0,
            lambda: uuid4().hex,
        )

    request_tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        Notification.__table__,
        VolunteerRequest.__table__,
        HelpRequest.__table__,
        BeneficiaryFile.__table__,
        SupportingDocument.__table__,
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


def assign_role(test_session, user_id: UUID, role_name: str) -> None:
    with test_session() as session:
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


def create_uploaded_document(client: TestClient, token: str) -> tuple[UUID, dict]:
    request_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert request_response.status_code == 201, request_response.text
    help_request_id = UUID(request_response.json()["id_help_req"])

    with patch("app.modules.requests.service.supabase_admin"):
        upload_response = client.post(
            f"/api/v1/requests/{help_request_id}/documents",
            files={
                "file": (
                    "justificatif.pdf",
                    b"%PDF-1.7\nJustificatif de test",
                    "application/pdf",
                )
            },
            headers={"Authorization": f"Bearer {token}"},
        )
    assert upload_response.status_code == 201, upload_response.text
    return help_request_id, upload_response.json()


def test_submit_volunteer_request_for_authenticated_user(request_client):
    client, test_session = request_client
    user_id, token = register_user(client, "volunteer-request@example.com")
    payload = {
        "availability": "Week-ends",
        "skills": ["Organisation", "logistique"],  # ⬅️ liste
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
            "skills": ["Organisation"],  # ⬅️ liste
            "motivations": "Aider.",
        },
    )

    assert response.status_code == 401


def test_get_my_requests_returns_only_authenticated_users_requests(request_client):
    client, _ = request_client
    _, user_token = register_user(client, "my-requests@example.com")
    _, other_token = register_user(client, "other-my-requests@example.com")

    volunteer_response = client.post(
        "/api/v1/requests/volunteer",
        json={"availability": "Week-ends", "skills": ["Organisation"]},  # ⬅️ liste
        headers={"Authorization": f"Bearer {user_token}"},
    )
    individual_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    association_response = client.post(
        "/api/v1/requests/help/association",
        json={"denomination": "Association Solidarité"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    other_request_response = client.post(
        "/api/v1/requests/volunteer",
        json={"availability": "En semaine"},
        headers={"Authorization": f"Bearer {other_token}"},
    )

    response = client.get(
        "/api/v1/requests/me",
        headers={"Authorization": f"Bearer {user_token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert {item["id_help_req"] for item in body["help_requests"]} == {
        individual_response.json()["id_help_req"],
        association_response.json()["id_help_req"],
    }
    assert {item["help_request_type"] for item in body["help_requests"]} == {
        "individual",
        "association",
    }
    assert [item["id_volunt_req"] for item in body["volunteer_requests"]] == [
        volunteer_response.json()["id_volunt_req"]
    ]
    assert other_request_response.json()["id_volunt_req"] not in {
        item["id_volunt_req"] for item in body["volunteer_requests"]
    }


def test_get_my_requests_returns_empty_lists_when_user_has_no_requests(request_client):
    client, _ = request_client
    _, token = register_user(client, "my-requests-empty@example.com")

    response = client.get(
        "/api/v1/requests/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json() == {"help_requests": [], "volunteer_requests": []}


def test_get_my_requests_requires_authentication(request_client):
    client, _ = request_client

    response = client.get("/api/v1/requests/me")

    assert response.status_code == 401


def test_get_help_request_detail_includes_documents_and_decision(request_client):
    client, _ = request_client
    _, owner_token = register_user(client, "request-detail-help@example.com")
    help_request_id, document = create_uploaded_document(client, owner_token)

    response = client.get(
        f"/api/v1/requests/{help_request_id}",
        headers={"Authorization": f"Bearer {owner_token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["request_type"] == "help"
    assert body["request"]["id_help_req"] == str(help_request_id)
    assert body["request"]["status"] == "Submissive"
    assert body["request"]["reply_at"] is None
    assert body["request"]["reason"] is None
    assert body["documents"] == [
        {
            "id_supp_doc": document["id_supp_doc"],
            "title": "justificatif.pdf",
        }
    ]
    assert "document_url" not in body["documents"][0]


def test_get_volunteer_request_detail_returns_no_documents(request_client):
    client, _ = request_client
    _, token = register_user(client, "request-detail-volunteer@example.com")
    create_response = client.post(
        "/api/v1/requests/volunteer",
        json={"availability": "Week-ends", "skills": ["Organisation"]},  # ⬅️ liste
        headers={"Authorization": f"Bearer {token}"},
    )
    volunteer_request_id = UUID(create_response.json()["id_volunt_req"])

    response = client.get(
        f"/api/v1/requests/{volunteer_request_id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["request_type"] == "volunteer"
    assert body["request"]["id_volunt_req"] == str(volunteer_request_id)
    assert body["request"]["status"] == "Submissive"
    assert body["documents"] == []


@pytest.mark.parametrize("role_name", ["Collection_Manager", "Administrator"])
def test_get_request_detail_allows_authorized_staff(request_client, role_name):
    client, test_session = request_client
    _, owner_token = register_user(
        client,
        f"request-detail-staff-owner-{role_name.lower()}@example.com",
    )
    staff_id, staff_token = register_user(
        client,
        f"request-detail-staff-{role_name.lower()}@example.com",
    )
    assign_role(test_session, staff_id, role_name)
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    help_request_id = UUID(create_response.json()["id_help_req"])

    response = client.get(
        f"/api/v1/requests/{help_request_id}",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200, response.text
    assert response.json()["request"]["id_help_req"] == str(help_request_id)


def test_get_request_detail_rejects_another_user(request_client):
    client, _ = request_client
    _, owner_token = register_user(client, "request-detail-owner@example.com")
    _, other_token = register_user(client, "request-detail-other@example.com")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    help_request_id = UUID(create_response.json()["id_help_req"])

    response = client.get(
        f"/api/v1/requests/{help_request_id}",
        headers={"Authorization": f"Bearer {other_token}"},
    )

    assert response.status_code == 403


def test_get_request_detail_returns_404_when_request_missing(request_client):
    client, _ = request_client
    _, token = register_user(client, "request-detail-missing@example.com")

    response = client.get(
        f"/api/v1/requests/{uuid4()}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404


def test_get_request_detail_requires_authentication(request_client):
    client, _ = request_client

    response = client.get(f"/api/v1/requests/{uuid4()}")

    assert response.status_code == 401


def test_provide_individual_help_request_complement_resubmits_request(request_client):
    client, test_session = request_client
    _, token = register_user(client, "complement-individual@example.com")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    help_request_id = UUID(create_response.json()["id_help_req"])
    with test_session() as session:
        help_request = session.get(HelpRequest, help_request_id)
        help_request.status = "Incomplete"
        session.commit()

    response = client.put(
        f"/api/v1/requests/{help_request_id}/complement",
        json={"nature_need": "Aide alimentaire et produits d'hygiène", "income": 950},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["request_type"] == "help"
    assert body["request"]["status"] == "Submissive"
    assert body["request"]["nature_need"] == "Aide alimentaire et produits d'hygiène"
    assert float(body["request"]["income"]) == 950
    with test_session() as session:
        assert session.get(HelpRequest, help_request_id).status == "Submissive"


def test_provide_association_help_request_complement_resubmits_request(request_client):
    client, test_session = request_client
    _, token = register_user(client, "complement-association@example.com")
    create_response = client.post(
        "/api/v1/requests/help/association",
        json={"denomination": "Association Solidarité"},
        headers={"Authorization": f"Bearer {token}"},
    )
    help_request_id = UUID(create_response.json()["id_help_req"])
    with test_session() as session:
        help_request = session.get(HelpRequest, help_request_id)
        help_request.status = "Incomplete"
        session.commit()

    response = client.put(
        f"/api/v1/requests/{help_request_id}/complement",
        json={"public_support": "Familles en situation de précarité"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200, response.text
    assert response.json()["request"]["status"] == "Submissive"
    assert response.json()["request"]["public_support"] == "Familles en situation de précarité"


def test_provide_volunteer_request_complement_resubmits_request(request_client):
    client, test_session = request_client
    _, token = register_user(client, "complement-volunteer@example.com")
    create_response = client.post(
        "/api/v1/requests/volunteer",
        json={"availability": "Week-ends"},
        headers={"Authorization": f"Bearer {token}"},
    )
    volunteer_request_id = UUID(create_response.json()["id_volunt_req"])
    with test_session() as session:
        volunteer_request = session.get(VolunteerRequest, volunteer_request_id)
        volunteer_request.status = "Incomplete"
        session.commit()

    response = client.put(
        f"/api/v1/requests/{volunteer_request_id}/complement",
        json={"skills": ["Organisation", "logistique"]},  # ⬅️ liste
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["request_type"] == "volunteer"
    assert body["request"]["status"] == "Submissive"
    assert body["request"]["skills"] == ["Organisation", "logistique"]


def test_provide_request_complement_rejects_non_owner(request_client):
    client, test_session = request_client
    _, owner_token = register_user(client, "complement-owner@example.com")
    _, other_token = register_user(client, "complement-other@example.com")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    help_request_id = UUID(create_response.json()["id_help_req"])
    with test_session() as session:
        help_request = session.get(HelpRequest, help_request_id)
        help_request.status = "Incomplete"
        session.commit()

    response = client.put(
        f"/api/v1/requests/{help_request_id}/complement",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {other_token}"},
    )

    assert response.status_code == 403


def test_provide_request_complement_requires_incomplete_status(request_client):
    client, _ = request_client
    _, token = register_user(client, "complement-status@example.com")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    help_request_id = UUID(create_response.json()["id_help_req"])

    response = client.put(
        f"/api/v1/requests/{help_request_id}/complement",
        json={"nature_need": "Aide alimentaire complétée"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 409


def test_provide_request_complement_rejects_fields_for_wrong_request_type(request_client):
    client, test_session = request_client
    _, token = register_user(client, "complement-invalid-field@example.com")
    create_response = client.post(
        "/api/v1/requests/volunteer",
        json={"availability": "Week-ends"},
        headers={"Authorization": f"Bearer {token}"},
    )
    volunteer_request_id = UUID(create_response.json()["id_volunt_req"])
    with test_session() as session:
        volunteer_request = session.get(VolunteerRequest, volunteer_request_id)
        volunteer_request.status = "Incomplete"
        session.commit()

    response = client.put(
        f"/api/v1/requests/{volunteer_request_id}/complement",
        json={"income": 800},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400


def test_provide_request_complement_requires_at_least_one_field(request_client):
    client, _ = request_client
    _, token = register_user(client, "complement-empty@example.com")

    response = client.put(
        f"/api/v1/requests/{uuid4()}/complement",
        json={},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_provide_request_complement_requires_authentication(request_client):
    client, _ = request_client

    response = client.put(
        f"/api/v1/requests/{uuid4()}/complement",
        json={"nature_need": "Aide alimentaire"},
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


def test_upload_help_request_document_for_owner(request_client):
    client, test_session = request_client
    user_id, token = register_user(client, "document-owner@example.com")
    request_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert request_response.status_code == 201, request_response.text
    help_request_id = UUID(request_response.json()["id_help_req"])
    pdf_bytes = b"%PDF-1.7\nJustificatif de test"

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        response = client.post(
            f"/api/v1/requests/{help_request_id}/documents",
            files={"file": ("justificatif.pdf", pdf_bytes, "application/pdf")},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["id_help_req"] == str(help_request_id)
    assert body["title"] == "justificatif.pdf"
    assert body["document_url"].startswith(f"{help_request_id}/")
    storage = supabase.storage.from_.return_value
    storage.upload.assert_called_once_with(
        path=body["document_url"],
        file=pdf_bytes,
        file_options={"content-type": "application/pdf", "upsert": "false"},
    )

    with test_session() as session:
        document = session.get(
            SupportingDocument,
            (help_request_id, UUID(body["id_supp_doc"])),
        )
        assert document is not None
        assert document.document_url == body["document_url"]
        assert document.title == "justificatif.pdf"


def test_upload_help_request_document_rejects_non_owner(request_client):
    client, _ = request_client
    owner_id, owner_token = register_user(client, "document-owner-2@example.com")
    _, other_token = register_user(client, "document-other@example.com")
    request_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    help_request_id = UUID(request_response.json()["id_help_req"])

    response = client.post(
        f"/api/v1/requests/{help_request_id}/documents",
        files={"file": ("justificatif.pdf", b"%PDF-1.7\nJustificatif", "application/pdf")},
        headers={"Authorization": f"Bearer {other_token}"},
    )

    assert response.status_code == 403


def test_upload_help_request_document_returns_404_for_unknown_request(request_client):
    client, _ = request_client
    _, token = register_user(client, "document-unknown@example.com")

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        response = client.post(
            f"/api/v1/requests/{uuid4()}/documents",
            files={"file": ("justificatif.pdf", b"%PDF-1.7\nJustificatif", "application/pdf")},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 404
    supabase.storage.from_.assert_not_called()


def test_upload_help_request_document_rejects_invalid_pdf(request_client):
    client, _ = request_client
    _, token = register_user(client, "document-invalid@example.com")
    request_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    help_request_id = UUID(request_response.json()["id_help_req"])

    response = client.post(
        f"/api/v1/requests/{help_request_id}/documents",
        files={"file": ("not-a-pdf.pdf", b"not a PDF", "application/pdf")},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400


def test_upload_help_request_document_rejects_files_over_5_mib(request_client):
    client, _ = request_client
    _, token = register_user(client, "document-large@example.com")
    request_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    help_request_id = UUID(request_response.json()["id_help_req"])
    oversized_pdf = b"%PDF-1.7\n" + b"x" * (5 * 1024 * 1024)

    response = client.post(
        f"/api/v1/requests/{help_request_id}/documents",
        files={"file": ("large.pdf", oversized_pdf, "application/pdf")},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 413


def test_download_help_request_document_for_owner(request_client):
    client, test_session = request_client
    _, token = register_user(client, "document-download-owner@example.com")
    help_request_id, document = create_uploaded_document(client, token)
    pdf_bytes = b"%PDF-1.7\nDownloaded test document"

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        supabase.storage.from_.return_value.download.return_value = pdf_bytes
        response = client.get(
            f"/api/v1/requests/{help_request_id}/documents/{document['id_supp_doc']}",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    assert response.content == pdf_bytes
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"] == (
        "attachment; filename*=UTF-8''justificatif.pdf"
    )
    assert response.headers["cache-control"] == "private, no-store"
    supabase.storage.from_.return_value.download.assert_called_once_with(document["document_url"])

    with test_session() as session:
        saved_document = session.get(
            SupportingDocument,
            (help_request_id, UUID(document["id_supp_doc"])),
        )
        assert saved_document is not None


@pytest.mark.parametrize("role_name", ["Collection_Manager", "Administrator"])
def test_download_help_request_document_for_authorized_staff(request_client, role_name):
    client, test_session = request_client
    owner_id, owner_token = register_user(
        client,
        f"document-owner-{role_name.lower()}@example.com",
    )
    staff_id, staff_token = register_user(
        client,
        f"document-staff-{role_name.lower()}@example.com",
    )
    assign_role(test_session, staff_id, role_name)
    help_request_id, document = create_uploaded_document(client, owner_token)

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        supabase.storage.from_.return_value.download.return_value = b"%PDF-1.7\nstaff"
        response = client.get(
            f"/api/v1/requests/{help_request_id}/documents/{document['id_supp_doc']}",
            headers={"Authorization": f"Bearer {staff_token}"},
        )

    assert response.status_code == 200, response.text
    supabase.storage.from_.return_value.download.assert_called_once_with(document["document_url"])


def test_download_help_request_document_rejects_other_user(request_client):
    client, _ = request_client
    _, owner_token = register_user(client, "document-download-owner-2@example.com")
    _, other_token = register_user(client, "document-download-other@example.com")
    help_request_id, document = create_uploaded_document(client, owner_token)

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        response = client.get(
            f"/api/v1/requests/{help_request_id}/documents/{document['id_supp_doc']}",
            headers={"Authorization": f"Bearer {other_token}"},
        )

    assert response.status_code == 403
    supabase.storage.from_.assert_not_called()


def test_download_help_request_document_returns_404_when_document_missing(request_client):
    client, _ = request_client
    _, token = register_user(client, "document-download-missing@example.com")
    request_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    help_request_id = UUID(request_response.json()["id_help_req"])

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        response = client.get(
            f"/api/v1/requests/{help_request_id}/documents/{uuid4()}",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 404
    supabase.storage.from_.assert_not_called()


def test_download_help_request_document_requires_authentication(request_client):
    client, _ = request_client
    help_request_id = uuid4()
    document_id = uuid4()

    response = client.get(
        f"/api/v1/requests/{help_request_id}/documents/{document_id}",
    )

    assert response.status_code == 401


@pytest.mark.parametrize("request_status", ["Submissive", "Incomplete"])
def test_delete_help_request_document_for_owner_when_request_allows_it(
    request_client,
    request_status,
):
    client, test_session = request_client
    _, token = register_user(
        client,
        f"document-delete-{request_status.lower()}@example.com",
    )
    help_request_id, document = create_uploaded_document(client, token)
    with test_session() as session:
        help_request = session.get(HelpRequest, help_request_id)
        help_request.status = request_status
        session.commit()

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        supabase.storage.from_.return_value.download.return_value = b"%PDF-1.7\nrestore"
        response = client.delete(
            f"/api/v1/requests/{help_request_id}/documents/{document['id_supp_doc']}",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 204
    supabase.storage.from_.return_value.remove.assert_called_once_with([document["document_url"]])
    with test_session() as session:
        assert (
            session.get(
                SupportingDocument,
                (help_request_id, UUID(document["id_supp_doc"])),
            )
            is None
        )


def test_delete_help_request_document_rejects_non_owner(request_client):
    client, _ = request_client
    _, owner_token = register_user(client, "document-delete-owner@example.com")
    _, other_token = register_user(client, "document-delete-other@example.com")
    help_request_id, document = create_uploaded_document(client, owner_token)

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        response = client.delete(
            f"/api/v1/requests/{help_request_id}/documents/{document['id_supp_doc']}",
            headers={"Authorization": f"Bearer {other_token}"},
        )

    assert response.status_code == 403
    supabase.storage.from_.assert_not_called()


def test_delete_help_request_document_rejects_accepted_request(request_client):
    client, test_session = request_client
    _, token = register_user(client, "document-delete-accepted@example.com")
    help_request_id, document = create_uploaded_document(client, token)
    with test_session() as session:
        help_request = session.get(HelpRequest, help_request_id)
        help_request.status = "Accept"
        session.commit()

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        response = client.delete(
            f"/api/v1/requests/{help_request_id}/documents/{document['id_supp_doc']}",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 409
    supabase.storage.from_.assert_not_called()


def test_delete_help_request_document_requires_authentication(request_client):
    client, _ = request_client

    response = client.delete(
        f"/api/v1/requests/{uuid4()}/documents/{uuid4()}",
    )

    assert response.status_code == 401


def test_delete_help_request_document_returns_404_for_unknown_document(request_client):
    client, _ = request_client
    _, token = register_user(client, "document-delete-missing@example.com")
    request_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {token}"},
    )
    help_request_id = UUID(request_response.json()["id_help_req"])

    with patch("app.modules.requests.service.supabase_admin") as supabase:
        response = client.delete(
            f"/api/v1/requests/{help_request_id}/documents/{uuid4()}",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 404
    supabase.storage.from_.assert_not_called()


def test_delete_help_request_document_restores_file_if_database_delete_fails(
    request_client,
):
    client, test_session = request_client
    _, token = register_user(client, "document-delete-db-failure@example.com")
    help_request_id, document = create_uploaded_document(client, token)
    pdf_bytes = b"%PDF-1.7\nrestore after database failure"

    with (
        patch("app.modules.requests.service.supabase_admin") as supabase,
        patch(
            "app.modules.requests.service.repo.delete_supporting_document",
            side_effect=SQLAlchemyError("database failure"),
        ),
    ):
        storage = supabase.storage.from_.return_value
        storage.download.return_value = pdf_bytes
        response = client.delete(
            f"/api/v1/requests/{help_request_id}/documents/{document['id_supp_doc']}",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 500
    storage.remove.assert_called_once_with([document["document_url"]])
    storage.upload.assert_called_once_with(
        path=document["document_url"],
        file=pdf_bytes,
        file_options={"content-type": "application/pdf", "upsert": "true"},
    )
    with test_session() as session:
        assert (
            session.get(
                SupportingDocument,
                (help_request_id, UUID(document["id_supp_doc"])),
            )
            is not None
        )


@pytest.mark.parametrize("role_name", ["Collection_Manager", "Administrator"])
def test_list_requests_returns_paginated_mixed_request_types(request_client, role_name):
    client, test_session = request_client
    requester_id, requester_token = register_user(
        client,
        f"processing-list-{role_name.lower()}@example.com",
    )
    staff_id, staff_token = register_user(
        client,
        f"processing-staff-{role_name.lower()}@example.com",
    )
    assign_role(test_session, staff_id, role_name)

    volunteer_response = client.post(
        "/api/v1/requests/volunteer",
        json={"skills": ["Logistique"]},  # ⬅️ liste
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    individual_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    association_response = client.post(
        "/api/v1/requests/help/association",
        json={"denomination": "Association Solidarité"},
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    assert volunteer_response.status_code == 201
    assert individual_response.status_code == 201
    assert association_response.status_code == 201

    first_page = client.get(
        "/api/v1/requests",
        params={"page": 1, "page_size": 2},
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    second_page = client.get(
        "/api/v1/requests",
        params={"page": 2, "page_size": 2},
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert first_page.status_code == 200, first_page.text
    assert second_page.status_code == 200, second_page.text
    first_body = first_page.json()
    second_body = second_page.json()
    assert first_body["total"] == 3
    assert first_body["page"] == 1
    assert first_body["page_size"] == 2
    assert len(first_body["items"]) == 2
    assert len(second_body["items"]) == 1
    assert {item["request_type"] for item in first_body["items"] + second_body["items"]} == {
        "individual",
        "association",
        "volunteer",
    }
    assert all(
        item["request"]["id_user_request"] == str(requester_id)
        for item in first_body["items"] + second_body["items"]
    )


def test_list_requests_applies_type_status_date_and_requester_filters(request_client):
    client, test_session = request_client
    requester_id, requester_token = register_user(
        client,
        "processing-filters-requester@example.com",
    )
    other_requester_id, other_token = register_user(
        client,
        "processing-filters-other@example.com",
    )
    staff_id, staff_token = register_user(client, "processing-filters-staff@example.com")
    assign_role(test_session, staff_id, "Collection_Manager")

    matching_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    other_response = client.post(
        "/api/v1/requests/volunteer",
        json={"skills": ["Logistique"]},  # ⬅️ liste
        headers={"Authorization": f"Bearer {other_token}"},
    )
    matching_id = UUID(matching_response.json()["id_help_req"])
    other_id = UUID(other_response.json()["id_volunt_req"])
    with test_session() as session:
        session.get(HelpRequest, matching_id).status = "Incomplete"
        session.get(VolunteerRequest, other_id).status = "Incomplete"
        session.commit()

    response = client.get(
        "/api/v1/requests",
        params={
            "type": "individual",
            "status": "Incomplete",
            "date_from": "2000-01-01T00:00:00",
            "date_to": "2999-12-31T23:59:59",
            "requester_id": str(requester_id),
        },
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["request_type"] == "individual"
    assert body["items"][0]["request"]["id_help_req"] == str(matching_id)

    other_requester_response = client.get(
        "/api/v1/requests",
        params={"requester_id": str(other_requester_id)},
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    assert other_requester_response.status_code == 200
    assert [
        item["request"]["id_volunt_req"] for item in other_requester_response.json()["items"]
    ] == [str(other_id)]


def test_list_requests_rejects_non_staff_and_requires_authentication(request_client):
    client, _ = request_client
    _, regular_user_token = register_user(client, "processing-non-staff@example.com")

    client.cookies.delete(ACCESS_TOKEN_COOKIE)
    unauthenticated_response = client.get("/api/v1/requests")
    forbidden_response = client.get(
        "/api/v1/requests",
        headers={"Authorization": f"Bearer {regular_user_token}"},
    )

    assert unauthenticated_response.status_code == 401
    assert forbidden_response.status_code == 403


def test_list_requests_rejects_invalid_filters_and_pagination(request_client):
    client, test_session = request_client
    staff_id, staff_token = register_user(
        client,
        "processing-invalid-filters@example.com",
    )
    assign_role(test_session, staff_id, "Collection_Manager")

    invalid_dates = client.get(
        "/api/v1/requests",
        params={
            "date_from": "2026-12-31T00:00:00",
            "date_to": "2026-01-01T00:00:00",
        },
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    invalid_page_size = client.get(
        "/api/v1/requests",
        params={"page_size": 101},
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert invalid_dates.status_code == 422
    assert invalid_page_size.status_code == 422


@pytest.mark.parametrize(
    ("create_path", "payload", "id_field", "role_name"),
    [
        (
            "/api/v1/requests/help/individual",
            {"nature_need": "Aide alimentaire"},
            "id_help_req",
            "Collection_Manager",
        ),
        (
            "/api/v1/requests/volunteer",
            {"skills": ["Logistique"]},  # ⬅️ liste
            "id_volunt_req",
            "Administrator",
        ),
    ],
)
def test_staff_can_take_charge_of_submitted_request(
    request_client,
    create_path,
    payload,
    id_field,
    role_name,
):
    client, test_session = request_client
    _, requester_token = register_user(client, f"review-requester-{id_field}@example.com")
    staff_id, staff_token = register_user(client, f"review-staff-{id_field}@example.com")
    assign_role(test_session, staff_id, role_name)
    create_response = client.post(
        create_path,
        json=payload,
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    request_id = UUID(create_response.json()[id_field])

    response = client.patch(
        f"/api/v1/requests/{request_id}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["request"]["status"] == "In_progress"
    assert body["request"]["id_user_response"] == str(staff_id)
    with test_session() as session:
        if id_field == "id_help_req":
            reviewed_request = session.get(HelpRequest, request_id)
        else:
            reviewed_request = session.get(VolunteerRequest, request_id)
        assert reviewed_request.status == "In_progress"
        assert reviewed_request.id_user_response == staff_id


def test_review_request_rejects_non_staff_and_requires_authentication(request_client):
    client, _ = request_client
    _, regular_user_token = register_user(client, "review-non-staff@example.com")

    client.cookies.delete(ACCESS_TOKEN_COOKIE)
    unauthenticated_response = client.patch(
        f"/api/v1/requests/{uuid4()}/review",
    )
    forbidden_response = client.patch(
        f"/api/v1/requests/{uuid4()}/review",
        headers={"Authorization": f"Bearer {regular_user_token}"},
    )

    assert unauthenticated_response.status_code == 401
    assert forbidden_response.status_code == 403


def test_review_request_requires_submitted_status(request_client):
    client, test_session = request_client
    requester_id, requester_token = register_user(client, "review-status-requester@example.com")
    staff_id, staff_token = register_user(client, "review-status-staff@example.com")
    assign_role(test_session, staff_id, "Collection_Manager")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    request_id = UUID(create_response.json()["id_help_req"])

    first_response = client.patch(
        f"/api/v1/requests/{request_id}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    second_response = client.patch(
        f"/api/v1/requests/{request_id}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert first_response.status_code == 200, first_response.text
    assert second_response.status_code == 409
    assert first_response.json()["request"]["id_user_request"] == str(requester_id)
    with test_session() as session:
        reviewed_request = session.get(HelpRequest, request_id)
        assert reviewed_request.status == "In_progress"
        assert reviewed_request.id_user_response == staff_id


def test_review_request_returns_404_when_request_is_missing(request_client):
    client, test_session = request_client
    staff_id, staff_token = register_user(client, "review-missing-staff@example.com")
    assign_role(test_session, staff_id, "Administrator")

    response = client.patch(
        f"/api/v1/requests/{uuid4()}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 404


def test_approve_help_request_creates_beneficiary_file_and_notification(request_client):
    client, test_session = request_client
    requester_id, requester_token = register_user(
        client,
        "approve-help-requester@example.com",
    )
    staff_id, staff_token = register_user(client, "approve-help-staff@example.com")
    assign_role(test_session, staff_id, "Collection_Manager")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    request_id = UUID(create_response.json()["id_help_req"])
    review_response = client.patch(
        f"/api/v1/requests/{request_id}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    assert review_response.status_code == 200, review_response.text

    response = client.post(
        f"/api/v1/requests/{request_id}/approve",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200, response.text
    assert response.json()["request"]["status"] == "Accept"
    assert response.json()["request"]["id_user_response"] == str(staff_id)
    assert response.json()["request"]["reply_at"]
    with test_session() as session:
        beneficiary_files = session.scalars(
            select(BeneficiaryFile).where(BeneficiaryFile.id_help_req == request_id)
        ).all()
        notification = session.scalar(
            select(Notification).where(
                Notification.id_user == requester_id,
                Notification.entity_id == request_id,
            )
        )
        assert len(beneficiary_files) == 1
        assert beneficiary_files[0].status == "activated"
        assert notification is not None
        assert notification.title == "Demande acceptée"
        assert notification.entity_type == "request"
        assert notification.is_read is False
        assert "a été acceptée" in notification.message


def test_approve_volunteer_request_assigns_beneficiary_role_and_notifies(request_client):
    client, test_session = request_client
    requester_id, requester_token = register_user(
        client,
        "approve-volunteer-requester@example.com",
    )
    staff_id, staff_token = register_user(client, "approve-volunteer-staff@example.com")
    assign_role(test_session, staff_id, "Administrator")
    create_response = client.post(
        "/api/v1/requests/volunteer",
        json={"skills": ["Logistique"]},  # ⬅️ liste
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    request_id = UUID(create_response.json()["id_volunt_req"])
    review_response = client.patch(
        f"/api/v1/requests/{request_id}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    assert review_response.status_code == 200, review_response.text

    response = client.post(
        f"/api/v1/requests/{request_id}/approve",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200, response.text
    assert response.json()["request"]["status"] == "Accept"
    with test_session() as session:
        beneficiary_role = session.scalar(select(Role).where(Role.role_name == "Beneficiary"))
        beneficiary_assignment = session.scalar(
            select(RoleAssignment).where(
                RoleAssignment.id_user == requester_id,
                RoleAssignment.id_role == beneficiary_role.id_role,
            )
        )
        notification = session.scalar(
            select(Notification).where(
                Notification.id_user == requester_id,
                Notification.entity_id == request_id,
            )
        )
        assert beneficiary_assignment is not None
        assert beneficiary_assignment.assignment_type == "assigned"
        assert notification is not None
        assert "bénévolat" in notification.message
        assert (
            session.scalar(select(BeneficiaryFile).where(BeneficiaryFile.id_help_req == request_id))
            is None
        )


def test_reject_request_stores_reason_and_notifies_requester(request_client):
    client, test_session = request_client
    requester_id, requester_token = register_user(
        client,
        "reject-requester@example.com",
    )
    staff_id, staff_token = register_user(client, "reject-staff@example.com")
    assign_role(test_session, staff_id, "Collection_Manager")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    request_id = UUID(create_response.json()["id_help_req"])
    client.patch(
        f"/api/v1/requests/{request_id}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    response = client.post(
        f"/api/v1/requests/{request_id}/reject",
        json={"reason": "  Les justificatifs sont insuffisants.  "},
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["request"]["status"] == "Refuse"
    assert body["request"]["reason"] == "Les justificatifs sont insuffisants."
    assert body["request"]["id_user_response"] == str(staff_id)
    assert body["request"]["reply_at"]
    with test_session() as session:
        notification = session.scalar(
            select(Notification).where(
                Notification.id_user == requester_id,
                Notification.entity_id == request_id,
            )
        )
        assert notification is not None
        assert notification.title == "Demande refusée"
        assert "Les justificatifs sont insuffisants." in notification.message


def test_request_complement_sets_incomplete_reason_and_notifies(request_client):
    client, test_session = request_client
    requester_id, requester_token = register_user(
        client,
        "request-complement-requester@example.com",
    )
    staff_id, staff_token = register_user(
        client,
        "request-complement-staff@example.com",
    )
    assign_role(test_session, staff_id, "Administrator")
    create_response = client.post(
        "/api/v1/requests/volunteer",
        json={"skills": ["Logistique"]},  # ⬅️ liste
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    request_id = UUID(create_response.json()["id_volunt_req"])
    client.patch(
        f"/api/v1/requests/{request_id}/review",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    response = client.post(
        f"/api/v1/requests/{request_id}/request-complement",
        json={"reason": "Merci de préciser vos disponibilités."},
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["request"]["status"] == "Incomplete"
    assert body["request"]["reason"] == "Merci de préciser vos disponibilités."
    with test_session() as session:
        notification = session.scalar(
            select(Notification).where(
                Notification.id_user == requester_id,
                Notification.entity_id == request_id,
            )
        )
        assert notification is not None
        assert notification.title == "Complément demandé"
        assert "préciser vos disponibilités" in notification.message
        assert notification.is_read is False


@pytest.mark.parametrize("action", ["reject", "request-complement"])
def test_request_decisions_require_a_non_blank_reason(request_client, action):
    client, test_session = request_client
    staff_id, staff_token = register_user(
        client,
        f"decision-reason-{action}@example.com",
    )
    assign_role(test_session, staff_id, "Collection_Manager")

    missing_reason = client.post(
        f"/api/v1/requests/{uuid4()}/{action}",
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    blank_reason = client.post(
        f"/api/v1/requests/{uuid4()}/{action}",
        json={"reason": "   "},
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert missing_reason.status_code == 422
    assert blank_reason.status_code == 422


@pytest.mark.parametrize(
    ("action", "payload"),
    [
        ("approve", None),
        ("reject", {"reason": "Motif"}),
        ("request-complement", {"reason": "Motif"}),
    ],
)
def test_request_decisions_require_staff_and_in_progress_status(
    request_client,
    action,
    payload,
):
    client, _ = request_client
    _, requester_token = register_user(
        client,
        f"decision-access-{action}@example.com",
    )
    request_id = uuid4()
    client.cookies.delete(ACCESS_TOKEN_COOKIE)
    unauthenticated_response = client.post(
        f"/api/v1/requests/{request_id}/{action}",
        json=payload,
    )
    forbidden_response = client.post(
        f"/api/v1/requests/{request_id}/{action}",
        json=payload,
        headers={"Authorization": f"Bearer {requester_token}"},
    )

    assert unauthenticated_response.status_code == 401
    assert forbidden_response.status_code == 403


def test_request_decision_rejects_request_not_in_progress(request_client):
    client, test_session = request_client
    _, requester_token = register_user(
        client,
        "decision-status-requester@example.com",
    )
    staff_id, staff_token = register_user(client, "decision-status-staff@example.com")
    assign_role(test_session, staff_id, "Collection_Manager")
    create_response = client.post(
        "/api/v1/requests/help/individual",
        json={"nature_need": "Aide alimentaire"},
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    request_id = UUID(create_response.json()["id_help_req"])

    response = client.post(
        f"/api/v1/requests/{request_id}/approve",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 409
    with test_session() as session:
        assert session.get(HelpRequest, request_id).status == "Submissive"
        assert (
            session.scalar(select(BeneficiaryFile).where(BeneficiaryFile.id_help_req == request_id))
            is None
        )
        assert (
            session.scalar(select(Notification).where(Notification.entity_id == request_id)) is None
        )
