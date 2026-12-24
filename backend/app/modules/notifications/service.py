from math import ceil
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.modules.notifications import repository
from app.modules.notifications.models import Notification


class NotificationNotFoundError(Exception):
    pass


class NotificationAccessError(Exception):
    pass


def count_my_unread_notifications(db: Session, user_id: UUID) -> int:
    return repository.count_unread_notifications(db, user_id)


def mark_notification_as_read(
    db: Session,
    notification_id: UUID,
    user_id: UUID,
) -> Notification:
    notification = repository.get_notification(db, notification_id)
    if notification is None:
        raise NotificationNotFoundError("Notification introuvable.")
    if notification.id_user != user_id:
        raise NotificationAccessError(
            "Vous n'êtes pas autorisé à modifier cette notification."
        )

    if not notification.is_read:
        try:
            repository.mark_notification_as_read(db, notification)
            db.commit()
            db.refresh(notification)
        except SQLAlchemyError:
            db.rollback()
            raise

    return notification


def mark_all_my_notifications_as_read(db: Session, user_id: UUID) -> int:
    try:
        updated_count = repository.mark_all_notifications_as_read(db, user_id)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
    return updated_count


def delete_my_notification(
    db: Session,
    notification_id: UUID,
    user_id: UUID,
) -> None:
    notification = repository.get_notification(db, notification_id)
    if notification is None:
        raise NotificationNotFoundError("Notification introuvable.")
    if notification.id_user != user_id:
        raise NotificationAccessError(
            "Vous n'êtes pas autorisé à supprimer cette notification."
        )

    try:
        repository.delete_notification(db, notification)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise


def list_my_notifications(
    db: Session,
    user_id: UUID,
    is_read: bool | None,
    page: int,
    page_size: int,
    offset: int | None = None,
) -> dict:
    items, total = repository.list_notifications(
        db,
        user_id,
        is_read,
        page,
        page_size,
        offset,
    )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total else 0,
    }
