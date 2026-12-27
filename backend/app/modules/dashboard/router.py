"""Endpoints HTTP du module dashboard."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import require_administrator
from app.database import get_db
from app.modules.auth.models import User
from app.modules.dashboard import service as dashboard_service
from app.modules.dashboard.schemas import DashboardOut

router = APIRouter(prefix="/admin", tags=["admin"])

DbSession = Annotated[Session, Depends(get_db)]
AdminUser = Annotated[User, Depends(require_administrator)]


@router.get("/dashboard", response_model=DashboardOut)
def adm01_get_dashboard(
    session: DbSession,
    user: AdminUser,
):
    """ADM-01 : Retourne les indicateurs clés du tableau de bord administrateur."""
    return dashboard_service.get_dashboard(session)
