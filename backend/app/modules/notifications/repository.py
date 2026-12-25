from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.modules.notifications.models import Notification


def count_unread_notifications(db: Session, user_id: UUID) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(
                Notification.id_user == user_id,
                Notification.is_read.is_(False),
            )
        )
        or 0
    )


def get_notification(db: Session, notification_id: UUID) -> Notification | None:
    return db.get(Notification, notification_id)


def mark_notification_as_read(db: Session, notification: Notification) -> None:
    notification.is_read = True
    notification.updated_at = datetime.now(UTC)
    db.flush()


def mark_all_notifications_as_read(db: Session, user_id: UUID) -> int:
    result = db.execute(
        update(Notification)
        .where(
            Notification.id_user == user_id,
            Notification.is_read.is_(False),
        )
        .values(
            is_read=True,
            updated_at=datetime.now(UTC),
        )
        .execution_options(synchronize_session=False)
    )
    return result.rowcount or 0


def delete_notification(db: Session, notification: Notification) -> None:
    db.delete(notification)
    db.flush()


def list_notifications(
    db: Session,
    user_id: UUID,
    is_read: bool | None,
    page: int,
    page_size: int,
    offset: int | None = None,
) -> tuple[list[Notification], int]:
    query = select(Notification).where(Notification.id_user == user_id)

    if is_read is not None:
        query = query.where(Notification.is_read.is_(is_read))

    count_query = select(func.count()).select_from(query.subquery())
    total = db.scalar(count_query) or 0

    effective_offset = offset if offset is not None else (page - 1) * page_size
    query = query.order_by(
        Notification.sent_at.desc().nullsfirst(),
        Notification.created_at.desc(),
    )
    items = list(db.scalars(query.offset(effective_offset).limit(page_size)).all())
    return items, total
