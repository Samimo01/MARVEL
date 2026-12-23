from collections.abc import Iterator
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
            session.get(Notification, notification_id).is_read
            for notification_id in unread_ids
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
