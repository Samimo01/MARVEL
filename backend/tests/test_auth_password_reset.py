"""Tests AUT-05 / AUT-06 : mot de passe oublié et réinitialisation."""

import hashlib
from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.modules.auth.cookies import ACCESS_TOKEN_COOKIE
from app.modules.auth.models import PasswordResetToken, RefreshToken


def _register_user(
    client: TestClient, email: str, password: str = "a-very-strong-password"
) -> tuple[UUID, str]:
    response = client.post(
        "/api/v1/auth/register",
        data={
            "firstname": "Ada",
            "lastname": "Lovelace",
            "email": email,
            "password": password,
            "tel": "0612345678",
        },
    )
    assert response.status_code == 201, response.text
    return UUID(response.json()["id_user"]), response.cookies.get(ACCESS_TOKEN_COOKIE)


# ============================================================
# AUT-05 : POST /auth/password/forgot
# ============================================================
def test_forgot_password_returns_generic_message_for_known_and_unknown_email(auth_client) -> None:
    client, _ = auth_client
    _register_user(client, "known@example.com")

    known = client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "known@example.com"},
    )
    unknown = client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "unknown@example.com"},
    )

    assert known.status_code == 200
    assert unknown.status_code == 200
    assert known.json() == unknown.json()
    assert known.json()["message"].startswith("Si un compte existe")


def test_forgot_password_creates_a_single_unused_token(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "forgot@example.com")

    response = client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "forgot@example.com"},
    )

    assert response.status_code == 200
    with test_session() as session:
        tokens = list(session.scalars(select(PasswordResetToken)).all())
        assert len(tokens) == 1
        assert tokens[0].id_user == user_id
        assert tokens[0].used_at is None
        expires = tokens[0].expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=UTC)
        assert expires > datetime.now(UTC)


def test_forgot_password_rate_limits_requests(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "rate@example.com")

    first = client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "rate@example.com"},
    )
    second = client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "rate@example.com"},
    )

    assert first.status_code == 200
    assert second.status_code == 200  # toujours 200 (générique)
    with test_session() as session:
        tokens = list(session.scalars(select(PasswordResetToken)).all())
        assert len(tokens) == 1  # un seul jeton créé


def test_forgot_password_invalidates_previous_unused_tokens(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "invalidate@example.com")

    client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "invalidate@example.com"},
    )
    # Simuler le passage du temps (> 1 minute)
    with test_session() as session:
        token = session.scalar(select(PasswordResetToken))
        token.created_at = datetime.now(UTC) - timedelta(minutes=2)
        session.commit()

    client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "invalidate@example.com"},
    )

    with test_session() as session:
        tokens = list(
            session.scalars(
                select(PasswordResetToken).order_by(PasswordResetToken.created_at)
            ).all()
        )
        assert len(tokens) == 2
        assert tokens[0].used_at is not None  # ancien invalidé
        assert tokens[1].used_at is None  # nouveau valide


# ============================================================
# AUT-06 : POST /auth/password/reset
# ============================================================
def _create_reset_token(
    test_session, user_id: UUID, raw: str, *, expired: bool = False, used: bool = False
) -> None:
    token_hash = hashlib.sha256(raw.encode()).hexdigest()
    with test_session() as session:
        session.add(
            PasswordResetToken(
                token_hash=token_hash,
                id_user=user_id,
                expires_at=(
                    datetime.now(UTC) - timedelta(minutes=1)
                    if expired
                    else datetime.now(UTC) + timedelta(minutes=30)
                ),
                used_at=datetime.now(UTC) if used else None,
            )
        )
        session.commit()


def test_reset_password_with_valid_token_changes_password(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "reset@example.com", "old-password-123")

    raw = "valid-token-1234567890abcdef"
    _create_reset_token(test_session, user_id, raw)

    response = client.post(
        "/api/v1/auth/password/reset",
        json={"token": raw, "new_password": "new-password-12345"},
    )

    assert response.status_code == 200, response.text
    assert "modifié" in response.json()["message"].lower()

    # L'ancien mot de passe ne fonctionne plus
    old_login = client.post(
        "/api/v1/auth/login",
        json={"email": "reset@example.com", "password": "old-password-123"},
    )
    assert old_login.status_code == 401

    # Le nouveau fonctionne
    new_login = client.post(
        "/api/v1/auth/login",
        json={"email": "reset@example.com", "password": "new-password-12345"},
    )
    assert new_login.status_code == 200


def test_reset_password_marks_token_as_used_and_revokes_sessions(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "revoke@example.com", "old-password-123")
    raw = "revoke-token-1234567890abcdef"
    _create_reset_token(test_session, user_id, raw)

    # Le register a déjà créé 1 refresh token. On en crée un 2ème via login.
    client.post(
        "/api/v1/auth/login",
        json={"email": "revoke@example.com", "password": "old-password-123"},
    )
    with test_session() as session:
        before = list(session.scalars(select(RefreshToken)).all())
        assert len(before) == 2  # ⬅️ 2 (register + login)
        assert all(r.revoked_at is None for r in before)

    response = client.post(
        "/api/v1/auth/password/reset",
        json={"token": raw, "new_password": "new-password-12345"},
    )

    assert response.status_code == 200
    with test_session() as session:
        token_record = session.scalar(select(PasswordResetToken))
        assert token_record.used_at is not None
        refresh_records = list(session.scalars(select(RefreshToken)).all())
        assert all(r.revoked_at is not None for r in refresh_records)


def test_reset_password_rejects_invalid_token(auth_client) -> None:
    client, _ = auth_client
    _register_user(client, "invalid@example.com")

    response = client.post(
        "/api/v1/auth/password/reset",
        json={
            "token": "invalid-token-1234567890abcdef",
            "new_password": "new-password-12345",
        },
    )

    assert response.status_code == 400
    assert "invalide" in response.json()["detail"].lower()


def test_reset_password_rejects_expired_token(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "expired@example.com")
    raw = "expired-token-1234567890abcdef"
    _create_reset_token(test_session, user_id, raw, expired=True)

    response = client.post(
        "/api/v1/auth/password/reset",
        json={"token": raw, "new_password": "new-password-12345"},
    )

    assert response.status_code == 400


def test_reset_password_rejects_reused_token(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "reused@example.com")
    raw = "reused-token-1234567890abcdef"
    _create_reset_token(test_session, user_id, raw, used=True)

    response = client.post(
        "/api/v1/auth/password/reset",
        json={"token": raw, "new_password": "new-password-12345"},
    )

    assert response.status_code == 400


def test_reset_password_rejects_weak_password(auth_client) -> None:
    client, test_session = auth_client
    user_id, _ = _register_user(client, "weak@example.com")
    raw = "weak-token-1234567890abcdef"
    _create_reset_token(test_session, user_id, raw)

    response = client.post(
        "/api/v1/auth/password/reset",
        json={"token": raw, "new_password": "short"},
    )

    assert response.status_code == 422
