"""Endpoints HTTP du module dashboard."""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import (
    get_current_user,
    require_administrator,
    require_beneficiary_or_admin,
    require_collection_manager_or_admin,
    require_stock_manager_or_admin,
    require_treasurer_or_admin,
    require_volunteer_or_admin,
)
from app.database import get_db
from app.modules.auth.models import User
from app.modules.dashboard import service as dashboard_service
from app.modules.dashboard.schemas import (
    AvailableDashboards,
    BeneficiaryDashboardOut,
    CollectionManagerDashboardOut,
    DashboardOut,
    StockManagerDashboardOut,
    TreasurerDashboardOut,
    VolunteerDashboardOut,
)

router = APIRouter(prefix="/admin", tags=["admin"])
role_router = APIRouter(prefix="/dashboard", tags=["dashboard"])

DbSession = Annotated[Session, Depends(get_db)]
AdminUser = Annotated[User, Depends(require_administrator)]
StockUser = Annotated[User, Depends(require_stock_manager_or_admin)]
CollectionUser = Annotated[User, Depends(require_collection_manager_or_admin)]
TreasurerUser = Annotated[User, Depends(require_treasurer_or_admin)]
BeneficiaryUser = Annotated[User, Depends(require_beneficiary_or_admin)]
VolunteerUser = Annotated[User, Depends(require_volunteer_or_admin)]


# ============================================================
# ADM-01 (existant)
# ============================================================
@router.get("/dashboard", response_model=DashboardOut)
def adm01_get_dashboard(session: DbSession, user: AdminUser):
    """ADM-01 : Indicateurs clés du tableau de bord administrateur."""
    return dashboard_service.get_dashboard(session)


# ============================================================
# DSH-00 : orientation
# ============================================================
@role_router.get("/me", response_model=AvailableDashboards)
def dsh00_get_available_dashboards(
    session: DbSession, user: Annotated[User, Depends(get_current_user)]
):
    """DSH-00 : Liste les dashboards accessibles à l'utilisateur courant."""
    return dashboard_service.get_available_dashboards(session, user)


# ============================================================
# DSH-01 : Stock_Manager
# ============================================================
@role_router.get("/stock-manager", response_model=StockManagerDashboardOut)
def dsh01_stock_manager_dashboard(
    session: DbSession,
    user: StockUser,
    from_: Annotated[datetime | None, Query(alias="from")] = None,
    to: Annotated[datetime | None, Query()] = None,
):
    """DSH-01 : Tableau de bord du gestionnaire de stock."""
    return dashboard_service.get_stock_manager_dashboard(session, user, from_=from_, to=to)


# ============================================================
# DSH-02 : Collection_Manager
# ============================================================
@role_router.get("/collection-manager", response_model=CollectionManagerDashboardOut)
def dsh02_collection_manager_dashboard(
    session: DbSession,
    user: CollectionUser,
    from_: Annotated[datetime | None, Query(alias="from")] = None,
    to: Annotated[datetime | None, Query()] = None,
):
    """DSH-02 : Tableau de bord du responsable collecte."""
    return dashboard_service.get_collection_manager_dashboard(session, user, from_=from_, to=to)


# ============================================================
# DSH-03 : Treasurer
# ============================================================
@role_router.get("/treasurer", response_model=TreasurerDashboardOut)
def dsh03_treasurer_dashboard(
    session: DbSession,
    user: TreasurerUser,
    from_: Annotated[datetime | None, Query(alias="from")] = None,
    to: Annotated[datetime | None, Query()] = None,
):
    """DSH-03 : Tableau de bord du trésorier."""
    return dashboard_service.get_treasurer_dashboard(session, user, from_=from_, to=to)


# ============================================================
# DSH-04 : Beneficiary (données personnelles uniquement)
# ============================================================
@role_router.get("/beneficiary", response_model=BeneficiaryDashboardOut)
def dsh04_beneficiary_dashboard(
    session: DbSession,
    user: BeneficiaryUser,
):
    """DSH-04 : Tableau de bord du bénéficiaire (données personnelles)."""
    return dashboard_service.get_beneficiary_dashboard(session, user)


# ============================================================
# DSH-05 : Volunteer
# ============================================================
@role_router.get("/volunteer", response_model=VolunteerDashboardOut)
def dsh05_volunteer_dashboard(
    session: DbSession,
    user: VolunteerUser,
    from_: Annotated[datetime | None, Query(alias="from")] = None,
    to: Annotated[datetime | None, Query()] = None,
):
    """DSH-05 : Tableau de bord du bénévole."""
    return dashboard_service.get_volunteer_dashboard(session, user, from_=from_, to=to)
