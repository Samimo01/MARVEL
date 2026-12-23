from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.modules.auth.models import User
from app.modules.notifications import service
from app.modules.notifications.schemas import (
    NotificationPageResponse,
    NotificationReadAllResponse,
    NotificationResponse,
    NotificationUnreadCountResponse,
)

router = APIRouter(tags=["Notifications"])

DbSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get(
    "/notifications/me/unread-count",
    summary="Not02 Compter mes notifications non lues",
    response_model=NotificationUnreadCountResponse,
)
def get_my_unread_notification_count(
    db: DbSession,
    user: CurrentUser,
):
    return {
        "unread_count": service.count_my_unread_notifications(db, user.id_user),
    }


@router.get(
    "/notifications/me",
    summary="Not01 Consulter mes notifications",
    description="Filtrer mes notifications par état lu/non lu et les paginer.",
    response_model=NotificationPageResponse,
)
def get_my_notifications(
    db: DbSession,
    user: CurrentUser,
    is_read: Annotated[bool | None, Query()] = None,
    read: Annotated[bool | None, Query()] = None,
    status: Annotated[str | None, Query()] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    size: Annotated[int | None, Query(ge=1, le=100)] = None,
    limit: Annotated[int | None, Query(ge=1, le=100)] = None,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    effective_is_read = is_read if is_read is not None else read

    if effective_is_read is None and status is not None:
        normalized_status = status.strip().lower()
        if normalized_status in {"read", "lu", "true", "1"}:
            effective_is_read = True
        elif normalized_status in {"unread", "non-lu", "non lu", "false", "0"}:
            effective_is_read = False

    effective_page_size = size or limit or page_size
    effective_page = (
        (offset // effective_page_size) + 1
        if offset
        else page
    )
    effective_offset = offset if offset else None

    return service.list_my_notifications(
        db,
        user.id_user,
        effective_is_read,
        effective_page,
        effective_page_size,
        effective_offset,
    )


@router.patch(
    "/notifications/{notification_id}/read",
    summary="Not03 Marquer une notification comme lue",
    response_model=NotificationResponse,
)
def mark_notification_as_read(
    notification_id: UUID,
    db: DbSession,
    user: CurrentUser,
):
    try:
        return service.mark_notification_as_read(
            db,
            notification_id,
            user.id_user,
        )
    except service.NotificationNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.NotificationAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc


@router.patch(
    "/notifications/me/read-all",
    summary="Not04 Marquer toutes mes notifications comme lues",
    response_model=NotificationReadAllResponse,
)
def mark_all_my_notifications_as_read(
    db: DbSession,
    user: CurrentUser,
):
    updated_count = service.mark_all_my_notifications_as_read(db, user.id_user)
    return {"updated_count": updated_count}


@router.delete(
    "/notifications/{notification_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    summary="Not05 Supprimer une notification",
)
def delete_my_notification(
    notification_id: UUID,
    db: DbSession,
    user: CurrentUser,
):
    try:
        service.delete_my_notification(db, notification_id, user.id_user)
    except service.NotificationNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except service.NotificationAccessError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
