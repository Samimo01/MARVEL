from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.modules.auth.cookies import ACCESS_TOKEN_COOKIE
from app.modules.auth.models import RefreshToken, RevokedToken, Role, RoleAssignment, User
from app.modules.notifications.models import Notification


@pytest.fixture()
def notification_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        "test-jwt-secret-for-tests-at-least-32-bytes",
    )
    monkeypatch.setattr(settings, "access_token_expire_minutes", 30)

    from sqlalchemy import create_engine
    from sqlalchemy.pool import StaticPool

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        Notification.__table__,
    ]
    Base.metadata.create_all(engine, tables=tables)
    test_session = sessionmaker(bind=engine, autoflush=False)

    def override_get_db() -> Iterator[Session]:
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            yield client, test_session
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(engine, tables=tables)
        engine.dispose()


def register_user(client: TestClient) -> tuple[str, dict[str, str]]:
    response = client.post(
        "/api/v1/auth/register",
        data={
            "firstname": "Test",
            "lastname": "Notification",
            "email": f"notification_{uuid4().hex[:8]}@example.com",
            "password": "a-very-strong-password",
            "tel": "0612345678",
        },
    )
    assert response.status_code == 201, response.text
    token = response.cookies.get(ACCESS_TOKEN_COOKIE)
    assert token
    return response.json()["id_user"], {"Authorization": f"Bearer {token}"}


def create_notification(
    test_session: sessionmaker[Session],
    user_id: UUID,
    *,
    is_read: bool = False,
) -> UUID:
    notification_id = uuid4()
    notification = Notification(
        id_notif=notification_id,
        id_user=user_id,
        title="Test",
        message="Notification de test",
        is_read=is_read,
    )
    with test_session() as session:
        session.add(notification)
        session.commit()
    return notification_id


def test_get_my_notifications_filters_and_paginates(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)

    with test_session() as session:
        session.add_all(
            [
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="Première",
                    message="Notification lue",
                    is_read=True,
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="Deuxième",
                    message="Notification non lue",
                    is_read=False,
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="Troisième",
                    message="Autre notification non lue",
                    is_read=False,
                ),
            ]
        )
        session.commit()

    response = client.get(
        "/api/v1/notifications/me",
        params={"is_read": "false", "page": 1, "page_size": 1},
        headers=headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert body["total_pages"] == 2
    assert body["page"] == 1
    assert body["page_size"] == 1
    assert len(body["items"]) == 1
    assert body["items"][0]["is_read"] is False


def test_get_my_notifications_returns_all_when_no_filter(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    """
    Onglet « Toutes » : sans is_read, retourne lues ET non-lues de l'utilisateur,
    en excluant les notifications des autres utilisateurs.
    """
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)
    other_user_id, _ = register_user(client)

    with test_session() as session:
        session.add_all(
            [
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="Lue",
                    message="msg",
                    is_read=True,
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="Non lue",
                    message="msg",
                    is_read=False,
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="Non lue 2",
                    message="msg",
                    is_read=False,
                ),
                # autre user : doit être exclu
                Notification(
                    id_notif=uuid4(),
                    id_user=UUID(other_user_id),
                    title="Autre",
                    message="msg",
                    is_read=False,
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/notifications/me", headers=headers)

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert len(body["items"]) == 3
    # Mix lues/non-lues : les deux présentes
    assert {item["is_read"] for item in body["items"]} == {True, False}
    # Aucune fuite d'un autre utilisateur
    assert all(item["title"] != "Autre" for item in body["items"])


def test_get_my_notifications_filters_read_only(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    """is_read=true → uniquement les lues (complément du test is_read=false)."""
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)

    with test_session() as session:
        session.add_all(
            [
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="R1",
                    message="msg",
                    is_read=True,
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="R2",
                    message="msg",
                    is_read=True,
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="NR",
                    message="msg",
                    is_read=False,
                ),
            ]
        )
        session.commit()

    response = client.get(
        "/api/v1/notifications/me",
        params={"is_read": "true"},
        headers=headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert len(body["items"]) == 2
    assert all(item["is_read"] is True for item in body["items"])


def test_get_my_notifications_default_pagination_and_empty_state(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    """Sans params → page=1, page_size=20 ; sans notif → total=0, total_pages=0."""
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)

    # 1) Liste vide
    response = client.get("/api/v1/notifications/me", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["items"] == []
    assert body["total"] == 0
    assert body["total_pages"] == 0
    assert body["page"] == 1
    assert body["page_size"] == 20

    # 2) Avec 3 notifications
    with test_session() as session:
        session.add_all(
            [
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title=f"N{i}",
                    message="msg",
                    is_read=False,
                )
                for i in range(3)
            ]
        )
        session.commit()

    response = client.get("/api/v1/notifications/me", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert body["page"] == 1
    assert body["page_size"] == 20
    assert body["total_pages"] == 1
    assert len(body["items"]) == 3


def test_get_my_notifications_supports_query_aliases(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    """
    Les alias `read` (bool) et `status` (str) pilotent le même filtre que `is_read`.
    Utile pour la rétrocompatibilité du frontend.
    """
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)

    with test_session() as session:
        session.add_all(
            [
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="R",
                    message="msg",
                    is_read=True,
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="NR",
                    message="msg",
                    is_read=False,
                ),
            ]
        )
        session.commit()

    # read=false
    resp = client.get(
        "/api/v1/notifications/me",
        params={"read": "false"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["total"] == 1
    assert resp.json()["items"][0]["is_read"] is False

    # status=read
    resp = client.get(
        "/api/v1/notifications/me",
        params={"status": "read"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["total"] == 1
    assert resp.json()["items"][0]["is_read"] is True

    # status=unread
    resp = client.get(
        "/api/v1/notifications/me",
        params={"status": "unread"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["total"] == 1
    assert resp.json()["items"][0]["is_read"] is False


def test_get_my_notifications_supports_offset_and_size(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    """Alternative à page/page_size : offset + size (ou limit)."""
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)

    with test_session() as session:
        session.add_all(
            [
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title=f"N{i}",
                    message="msg",
                    is_read=False,
                )
                for i in range(5)
            ]
        )
        session.commit()

    response = client.get(
        "/api/v1/notifications/me",
        params={"offset": 2, "size": 2},
        headers=headers,
    )

    assert response.status_code == 200
    body = response.json()
    # effective_page = offset // size + 1 = 2, effective_page_size = 2
    assert body["page"] == 2
    assert body["page_size"] == 2
    assert body["total"] == 5
    assert body["total_pages"] == 3
    assert len(body["items"]) == 2


def test_get_my_notifications_orders_by_sent_at_nullsfirst_then_created_at(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    """ORDER BY sent_at DESC NULLS FIRST, created_at DESC (cf. repository.list_notifications)."""
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)

    with test_session() as session:
        session.add_all(
            [
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="old",
                    message="msg",
                    is_read=False,
                    sent_at=datetime(2024, 1, 1, tzinfo=UTC),
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="recent",
                    message="msg",
                    is_read=False,
                    sent_at=datetime(2025, 1, 1, tzinfo=UTC),
                ),
                Notification(
                    id_notif=uuid4(),
                    id_user=user_uuid,
                    title="null_sent",
                    message="msg",
                    is_read=False,
                    sent_at=None,
                ),
            ]
        )
        session.commit()

    response = client.get("/api/v1/notifications/me", headers=headers)
    assert response.status_code == 200
    titles = [item["title"] for item in response.json()["items"]]
    # NULLS FIRST → "null_sent", puis DESC → "recent" (2025), puis "old" (2024)
    assert titles == ["null_sent", "recent", "old"]


def test_get_my_notifications_includes_event_metadata(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    """
    Le frontend se base sur event_type (icône), entity_type/entity_id (navigation)
    et sent_at (tri). Vérifie qu'ils sont bien exposés par l'API.
    """
    client, test_session = notification_client
    user_id, headers = register_user(client)
    user_uuid = UUID(user_id)
    entity_id = uuid4()
    sent_at = datetime(2025, 6, 15, 12, 0, tzinfo=UTC)

    with test_session() as session:
        session.add(
            Notification(
                id_notif=uuid4(),
                id_user=user_uuid,
                title="Demande refusée",
                message="Votre demande a été refusée. Motif : Pièces incomplètes.",
                sent_at=sent_at,
                entity_type="help_request",
                entity_id=entity_id,
                event_type="help_request.refused",
                is_read=False,
            )
        )
        session.commit()

    response = client.get("/api/v1/notifications/me", headers=headers)

    assert response.status_code == 200
    item = response.json()["items"][0]
    assert item["event_type"] == "help_request.refused"
    assert item["entity_type"] == "help_request"
    assert item["entity_id"] == str(entity_id)
    assert item["sent_at"] is not None
    assert item["title"] == "Demande refusée"
    assert "Pièces incomplètes" in item["message"]
    assert item["is_read"] is False


def test_get_my_notifications_requires_authentication(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, _ = notification_client

    response = client.get("/api/v1/notifications/me")

    assert response.status_code == 401


def test_get_my_unread_notification_count_is_scoped_to_authenticated_user(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, test_session = notification_client
    user_id, headers = register_user(client)
    other_user_id, _ = register_user(client)

    create_notification(test_session, UUID(user_id))
    create_notification(test_session, UUID(user_id))
    create_notification(test_session, UUID(user_id), is_read=True)
    create_notification(test_session, UUID(other_user_id))

    response = client.get(
        "/api/v1/notifications/me/unread-count",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json() == {"unread_count": 2}


def test_mark_notification_as_read_updates_only_owned_notification(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, test_session = notification_client
    user_id, headers = register_user(client)
    notification_id = create_notification(test_session, UUID(user_id))

    response = client.patch(
        f"/api/v1/notifications/{notification_id}/read",
        headers=headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["id_notif"] == str(notification_id)
    assert response.json()["is_read"] is True
    assert response.json()["updated_at"]
    with test_session() as session:
        saved_notification = session.get(Notification, notification_id)
        assert saved_notification.is_read is True


def test_mark_notification_as_read_returns_403_for_another_user(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, test_session = notification_client
    owner_id, _ = register_user(client)
    _, other_user_headers = register_user(client)
    notification_id = create_notification(test_session, UUID(owner_id))

    response = client.patch(
        f"/api/v1/notifications/{notification_id}/read",
        headers=other_user_headers,
    )

    assert response.status_code == 403


def test_mark_notification_as_read_returns_404_when_missing(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, _ = notification_client
    _, headers = register_user(client)

    response = client.patch(
        f"/api/v1/notifications/{uuid4()}/read",
        headers=headers,
    )

    assert response.status_code == 404


def test_mark_all_my_notifications_as_read_preserves_other_users_notifications(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, test_session = notification_client
    user_id, headers = register_user(client)
    other_user_id, _ = register_user(client)
    unread_ids = [
        create_notification(test_session, UUID(user_id)),
        create_notification(test_session, UUID(user_id)),
    ]
    read_id = create_notification(test_session, UUID(user_id), is_read=True)
    other_user_notification_id = create_notification(
        test_session,
        UUID(other_user_id),
    )

    response = client.patch(
        "/api/v1/notifications/me/read-all",
        headers=headers,
    )

    assert response.status_code == 200, response.text
    assert response.json() == {"updated_count": 2}
    with test_session() as session:
        assert all(
            session.get(Notification, notification_id).is_read for notification_id in unread_ids
        )
        assert session.get(Notification, read_id).is_read is True
        assert session.get(Notification, other_user_notification_id).is_read is False


def test_delete_my_notification_removes_only_owned_notification(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, test_session = notification_client
    user_id, headers = register_user(client)
    notification_id = create_notification(test_session, UUID(user_id))

    response = client.delete(
        f"/api/v1/notifications/{notification_id}",
        headers=headers,
    )

    assert response.status_code == 204
    with test_session() as session:
        assert session.get(Notification, notification_id) is None


def test_delete_notification_returns_403_for_another_user(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, test_session = notification_client
    owner_id, _ = register_user(client)
    _, other_user_headers = register_user(client)
    notification_id = create_notification(test_session, UUID(owner_id))

    response = client.delete(
        f"/api/v1/notifications/{notification_id}",
        headers=other_user_headers,
    )

    assert response.status_code == 403


def test_delete_notification_returns_404_when_missing(
    notification_client: tuple[TestClient, sessionmaker[Session]],
):
    client, _ = notification_client
    _, headers = register_user(client)

    response = client.delete(
        f"/api/v1/notifications/{uuid4()}",
        headers=headers,
    )

    assert response.status_code == 404


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/api/v1/notifications/me/unread-count"),
        ("PATCH", f"/api/v1/notifications/{uuid4()}/read"),
        ("PATCH", "/api/v1/notifications/me/read-all"),
        ("DELETE", f"/api/v1/notifications/{uuid4()}"),
    ],
)
def test_notification_management_endpoints_require_authentication(
    notification_client: tuple[TestClient, sessionmaker[Session]],
    method: str,
    path: str,
):
    client, _ = notification_client

    response = client.request(method, path)

    assert response.status_code == 401
