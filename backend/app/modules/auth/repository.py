from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session

from app.modules.auth.models import (
    PasswordResetToken,
    RefreshToken,
    RevokedToken,
    Role,
    RoleAssignment,
    User,
)


def get_user_by_email(session: Session, email: str) -> User | None:
    return session.scalar(select(User).where(func.lower(User.email) == email.lower()))


def get_user_by_id(session: Session, id_user: UUID) -> User | None:
    return session.get(User, id_user)


def list_users(
    session: Session,
    *,
    search: str | None,
    active: bool | None,
    limit: int,
    offset: int,
) -> list[User]:
    statement = select(User)
    if search:
        pattern = f"%{search.strip()}%"
        full_name = User.firstname + " " + User.lastname
        statement = statement.where(
            or_(
                User.firstname.ilike(pattern),
                User.lastname.ilike(pattern),
                full_name.ilike(pattern),
                User.email.ilike(pattern),
            )
        )
    if active is not None:
        statement = statement.where(User.active.is_(active))

    statement = statement.order_by(User.created_at.desc(), User.id_user).limit(limit).offset(offset)
    return list(session.scalars(statement).all())


def is_token_revoked(session: Session, token_id: str) -> bool:
    return session.get(RevokedToken, token_id) is not None


def add_user(session: Session, user: User) -> None:
    session.add(user)
    session.flush()
    session.refresh(user)


def get_role_by_name(session: Session, role_name: str) -> Role | None:
    return session.scalar(select(Role).where(Role.role_name == role_name))


def get_latest_role_assignment(
    session: Session, user_id: UUID, role_name: str
) -> RoleAssignment | None:
    statement = (
        select(RoleAssignment)
        .join(Role, Role.id_role == RoleAssignment.id_role)
        .where(
            RoleAssignment.id_user == user_id,
            Role.role_name == role_name,
        )
        .order_by(
            RoleAssignment.created_at.desc(),
            RoleAssignment.id_role_assignment.desc(),
        )
        .limit(1)
    )
    return session.scalar(statement)


def list_role_assignments_for_user(
    session: Session, user_id: UUID
) -> list[tuple[RoleAssignment, str]]:
    statement = (
        select(RoleAssignment, Role.role_name)
        .join(Role, Role.id_role == RoleAssignment.id_role)
        .where(RoleAssignment.id_user == user_id)
        .order_by(
            RoleAssignment.created_at.desc(),
            RoleAssignment.id_role_assignment.desc(),
        )
    )
    return [(assignment, role_name) for assignment, role_name in session.execute(statement)]


def list_role_assignments_for_role(session: Session, role_id: UUID) -> list[RoleAssignment]:
    statement = (
        select(RoleAssignment)
        .where(RoleAssignment.id_role == role_id)
        .order_by(
            RoleAssignment.id_user,
            RoleAssignment.created_at.desc(),
            RoleAssignment.id_role_assignment.desc(),
        )
    )
    return list(session.scalars(statement).all())


def get_last_reset_token(session: Session, user_id: UUID) -> PasswordResetToken | None:
    """Dernier jeton de réinitialisation créé pour cet utilisateur (même utilisé)."""
    return session.scalar(
        select(PasswordResetToken)
        .where(PasswordResetToken.id_user == user_id)
        .order_by(PasswordResetToken.created_at.desc())
        .limit(1)
    )


def invalidate_unused_tokens(session: Session, user_id: UUID) -> None:
    """Marque tous les jetons non utilisés comme utilisés (invalidation)."""
    session.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.id_user == user_id,
            PasswordResetToken.used_at.is_(None),
        )
        .values(used_at=datetime.now(UTC))
    )


def add_reset_token(session: Session, token: PasswordResetToken) -> None:
    session.add(token)
    session.flush()


def get_reset_token_for_update(session: Session, token_hash: str) -> PasswordResetToken | None:
    return session.scalar(
        select(PasswordResetToken)
        .where(PasswordResetToken.token_hash == token_hash)
        .with_for_update()
    )


def get_user_for_update(session: Session, user_id: UUID) -> User | None:
    return session.scalar(select(User).where(User.id_user == user_id).with_for_update())


def revoke_all_refresh_tokens(session: Session, user_id: UUID) -> None:
    """Révoque tous les refresh tokens actifs de l'utilisateur."""
    session.execute(
        update(RefreshToken)
        .where(
            RefreshToken.id_user == user_id,
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=datetime.now(UTC))
    )
