"""Tests du module natural_donations."""

from collections.abc import Iterator
from decimal import Decimal
from unittest.mock import patch
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.modules.auth.cookies import ACCESS_TOKEN_COOKIE
from app.modules.auth.models import RefreshToken, RevokedToken, Role, RoleAssignment, User
from app.modules.campaigns.models import Campaign
from app.modules.natural_donations.models import (
    Collect,
    NaturalDon,
    NaturalDonItem,
    ObjectType,
)
from app.modules.stock.models import Stock


# ============================================================
# FIXTURE
# ============================================================
@pytest.fixture()
def natural_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        "test-jwt-secret-for-tests-at-least-32-bytes",
    )
    monkeypatch.setattr(settings, "access_token_expire_minutes", 30 * 24 * 60)

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    test_tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        Campaign.__table__,
        ObjectType.__table__,
        Collect.__table__,
        NaturalDon.__table__,
        NaturalDonItem.__table__,
        Stock.__table__,
    ]
    Base.metadata.create_all(engine, tables=test_tables)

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
        Base.metadata.drop_all(engine, tables=test_tables)
        engine.dispose()


# ============================================================
# HELPERS
# ============================================================
def _register_test_user(client: TestClient, email: str) -> tuple[UUID, str]:
    response = client.post(
        "/api/v1/auth/register",
        data={
            "firstname": "User",
            "lastname": "Test",
            "email": email,
            "password": "a-very-strong-password",
            "tel": "0612345678",
        },
    )
    assert response.status_code == 201
    token = response.cookies.get(ACCESS_TOKEN_COOKIE)
    assert token
    return UUID(response.json()["id_user"]), token


def _assign_administrator_role(test_session, user_id: UUID) -> None:
    with test_session() as session:
        user = session.get(User, user_id)
        role = Role(role_name="Administrator")
        session.add(role)
        session.flush()
        session.add(
            RoleAssignment(
                id_user=user.id_user,
                id_role=role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()


def _assign_stock_manager_role(test_session, user_id: UUID) -> None:
    with test_session() as session:
        stock_role = session.scalar(
            select(Role).where(Role.role_name == "Stock_Manager")
        )
        if stock_role is None:
            stock_role = Role(role_name="Stock_Manager")
            session.add(stock_role)
            session.flush()
        session.add(
            RoleAssignment(
                id_user=user_id,
                id_role=stock_role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()


def _create_test_campaign(client: TestClient, headers: dict) -> str:
    payload = {
        "title": f"Campagne Nature {uuid4().hex[:6]}",
        "goal": 10000.00,
        "categories": ["Food_aid"],
    }
    res = client.post("/api/v1/campaigns", json=payload, headers=headers)
    assert res.status_code == 201
    return res.json()["id_campaign"]


def _create_test_object_type(
    client: TestClient,
    headers: dict,
    name: str = "Vêtements",
) -> str:
    res = client.post(
        "/api/v1/admin/object-types",
        json={"name": name},
        headers=headers,
    )
    assert res.status_code == 201
    return res.json()["id_object"]


def _create_natural_don_with_item(
    client: TestClient,
    test_session,
    admin_headers: dict,
) -> tuple[str, str]:
    """Crée un don naturel + 1 item, retourne (id_don_n, id_nat)."""
    obj_id = _create_test_object_type(client, admin_headers, f"Objet {uuid4().hex[:4]}")
    payload = {
        "recovery_mode": "Deposit",
        "items": [
            {
                "id_object": obj_id,
                "declared_quantity": 5,
                "declared_state": "New",
            }
        ],
    }
    res = client.post(
        "/api/v1/donations/natural",
        json=payload,
        headers=admin_headers,
    )
    assert res.status_code == 201
    data = res.json()
    return data["id_don_n"], data["items"][0]["id_nat"]


# ============================================================
# TESTS OBJECT TYPES (NAT-01, NAT-15 à NAT-18)
# ============================================================
def test_nat01_list_active_object_types(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_obj@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    _create_test_object_type(client, headers, "Riz")
    _create_test_object_type(client, headers, "Huile")
    obj3 = _create_test_object_type(client, headers, "Périmé")
    client.patch(
        f"/api/v1/admin/object-types/{obj3}/activation?is_active=false",
        headers=headers,
    )

    res = client.get("/api/v1/object-types", headers=headers)
    assert res.status_code == 200
    assert len(res.json()) == 2
    names = [o["name"] for o in res.json()]
    assert "Riz" in names and "Huile" in names
    assert "Périmé" not in names


def test_nat15_to_18_object_type_crud(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_crud@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    obj_id = _create_test_object_type(client, headers, "Meubles")

    res_upd = client.put(
        f"/api/v1/admin/object-types/{obj_id}",
        json={"description": "Meubles en bois"},
        headers=headers,
    )
    assert res_upd.status_code == 200
    assert res_upd.json()["description"] == "Meubles en bois"

    res_off = client.patch(
        f"/api/v1/admin/object-types/{obj_id}/activation?is_active=false",
        headers=headers,
    )
    assert res_off.status_code == 200
    assert res_off.json()["is_active"] is False

    res_all = client.get("/api/v1/admin/object-types", headers=headers)
    assert res_all.status_code == 200
    assert len(res_all.json()) == 1


# ============================================================
# TESTS DONS NATURELS (NAT-02 à NAT-11)
# ============================================================
def test_nat02_create_natural_don(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_nat@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    obj_id = _create_test_object_type(client, headers, "Riz")
    campaign_id = _create_test_campaign(client, headers)

    payload = {
        "recovery_mode": "Deposit",
        "id_campaign": campaign_id,
        "items": [
            {
                "id_object": obj_id,
                "declared_quantity": 10,
                "declared_state": "New",
            },
            {
                "id_object": obj_id,
                "declared_quantity": 5,
                "declared_state": "Good",
            },
        ],
    }
    res = client.post("/api/v1/donations/natural", json=payload, headers=headers)

    assert res.status_code == 201
    data = res.json()
    assert data["status"] == "Declare"
    assert len(data["items"]) == 2

    quantities = [float(item["declared_quantity"]) for item in data["items"]]
    assert quantities == [10.0, 5.0]

    states = [item["declared_state"] for item in data["items"]]
    assert states == ["New", "Good"]


def test_nat04_cancel_natural_don(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_cancel@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, _ = _create_natural_don_with_item(client, test_session, headers)
    res_del = client.delete(f"/api/v1/donations/natural/{id_don_n}", headers=headers)
    assert res_del.status_code == 204


def test_nat05_and_nat06_list_and_detail(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_list@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    _create_natural_don_with_item(client, test_session, headers)
    _create_natural_don_with_item(client, test_session, headers)

    res_list = client.get("/api/v1/donations/natural?status=Declare", headers=headers)
    assert res_list.status_code == 200
    assert len(res_list.json()) == 2

    don_id = res_list.json()[0]["id_don_n"]
    res_detail = client.get(f"/api/v1/donations/natural/{don_id}", headers=headers)
    assert res_detail.status_code == 200
    assert len(res_detail.json()["items"]) == 1


def test_natural_donor_can_only_list_and_view_own_donations(natural_client) -> None:
    client, test_session = natural_client
    admin_id, admin_token = _register_test_user(client, "admin_nat_owner@example.com")
    _assign_administrator_role(test_session, admin_id)
    _, owner_token = _register_test_user(client, "natural_owner@example.com")
    _, stranger_token = _register_test_user(client, "natural_stranger@example.com")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}
    object_id = _create_test_object_type(client, admin_headers)
    created = client.post(
        "/api/v1/donations/natural",
        json={
            "recovery_mode": "Deposit",
            "items": [
                {
                    "id_object": object_id,
                    "declared_quantity": 2,
                    "declared_state": "Good",
                }
            ],
        },
        headers=owner_headers,
    )
    donation_id = created.json()["id_don_n"]

    owner_list = client.get("/api/v1/donations/natural/me", headers=owner_headers)
    stranger_list = client.get("/api/v1/donations/natural/me", headers=stranger_headers)
    assert owner_list.status_code == 200
    assert [donation["id_don_n"] for donation in owner_list.json()] == [donation_id]
    assert stranger_list.status_code == 200
    assert stranger_list.json() == []

    owner_detail = client.get(
        f"/api/v1/donations/natural/{donation_id}",
        headers=owner_headers,
    )
    stranger_detail = client.get(
        f"/api/v1/donations/natural/{donation_id}",
        headers=stranger_headers,
    )
    assert owner_detail.status_code == 200
    assert len(owner_detail.json()["items"]) == 1
    assert stranger_detail.status_code == 403


def test_nat07_and_nat08_validate_and_reject(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_val@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    don1_id, _ = _create_natural_don_with_item(client, test_session, headers)
    res_val = client.post(f"/api/v1/donations/natural/{don1_id}/validate", headers=headers)
    assert res_val.status_code == 200
    assert res_val.json()["status"] == "valid"

    don2_id, _ = _create_natural_don_with_item(client, test_session, headers)
    res_rej = client.post(
        f"/api/v1/donations/natural/{don2_id}/reject",
        json={"refusal_reason": "Objets cassés"},
        headers=headers,
    )
    assert res_rej.status_code == 200
    assert res_rej.json()["status"] == "Refuse"
    assert res_rej.json()["refusal_reason"] == "Objets cassés"


def test_nat09_plan_collect(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_plan@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    obj_id = _create_test_object_type(client, headers, "Riz")
    payload = {
        "recovery_mode": "Collect",
        "items": [
            {
                "id_object": obj_id,
                "declared_quantity": 1,
                "declared_state": "New",
            }
        ],
    }
    don = client.post("/api/v1/donations/natural", json=payload, headers=headers).json()
    client.post(
        f"/api/v1/donations/natural/{don['id_don_n']}/validate",
        headers=headers,
    )

    plan_payload = {
        "planned_at": "2024-12-01T10:00:00Z",
        "collection_address": "Cité 12, Alger",
    }
    res_plan = client.post(
        f"/api/v1/donations/natural/{don['id_don_n']}/collects",
        json=plan_payload,
        headers=headers,
    )
    assert res_plan.status_code == 200
    assert res_plan.json()["status"] == "Collection_Planned"


def test_nat10_and_nat11_reception_and_stock_in(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_stock@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, id_nat = _create_natural_don_with_item(client, test_session, headers)
    client.post(f"/api/v1/donations/natural/{id_don_n}/validate", headers=headers)

    reception_payload = {
        "received_quantity": 4,
        "received_state": "Good",
        "is_compliant": False,
        "non_compliant_reason": "1 manquant",
    }
    res_rec = client.put(
        f"/api/v1/donations/natural/{id_don_n}/items/{id_nat}/reception",
        json=reception_payload,
        headers=headers,
    )
    assert res_rec.status_code == 200
    assert res_rec.json()["received_quantity"] == "4.00"

    res_stock = client.post(f"/api/v1/donations/natural/{id_don_n}/stock-in", headers=headers)
    assert res_stock.status_code == 200
    assert res_stock.json()["status"] == "In_Stock"
    items = res_stock.json()["items"]
    assert len(items) >= 1
    assert items[0]["id_stock"] is None
    with test_session() as session:
        assert session.scalars(select(Stock)).all() == []


def test_nat11_stock_in_links_only_compliant_items_and_updates_stock_quantity(
    natural_client,
) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat11_stock_in@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}
    object_type_id = _create_test_object_type(client, headers, "Couvertures")

    donation = client.post(
        "/api/v1/donations/natural",
        json={
            "recovery_mode": "Deposit",
            "items": [
                {
                    "id_object": object_type_id,
                    "declared_quantity": 5,
                    "declared_state": "New",
                    "description": "Couverture 1",
                },
                {
                    "id_object": object_type_id,
                    "declared_quantity": 5,
                    "declared_state": "New",
                    "description": "Couverture 2",
                },
            ],
        },
        headers=headers,
    )
    assert donation.status_code == 201
    donation_data = donation.json()
    donation_id = donation_data["id_don_n"]
    item_ids = [item["id_nat"] for item in donation_data["items"]]

    assert (
        client.post(
            f"/api/v1/donations/natural/{donation_id}/validate",
            headers=headers,
        ).status_code
        == 200
    )
    for item_id, received_quantity, is_compliant in (
        (item_ids[0], 4, True),
        (item_ids[1], 3, False),
    ):
        reception = client.put(
            f"/api/v1/donations/natural/{donation_id}/items/{item_id}/reception",
            json={
                "received_quantity": received_quantity,
                "received_state": "Good",
                "is_compliant": is_compliant,
                "non_compliant_reason": None if is_compliant else "Article abîmé",
            },
            headers=headers,
        )
        assert reception.status_code == 200

    stock_in = client.post(
        f"/api/v1/donations/natural/{donation_id}/stock-in",
        headers=headers,
    )
    assert stock_in.status_code == 200
    stocked_items_by_id = {
        item["id_nat"]: item for item in stock_in.json()["items"]
    }
    compliant_item = stocked_items_by_id[item_ids[0]]
    non_compliant_item = stocked_items_by_id[item_ids[1]]
    stock_id = UUID(compliant_item["id_stock"])
    assert non_compliant_item["id_stock"] is None

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.id_object == UUID(object_type_id)
        assert stock.title == "Couvertures"
        assert stock.available_quantity == 4
        assert len(session.scalars(select(Stock)).all()) == 1

    second_donation = client.post(
        "/api/v1/donations/natural",
        json={
            "recovery_mode": "Deposit",
            "items": [
                {
                    "id_object": object_type_id,
                    "declared_quantity": 5,
                    "declared_state": "New",
                }
            ],
        },
        headers=headers,
    )
    assert second_donation.status_code == 201
    second_donation_data = second_donation.json()
    second_donation_id = second_donation_data["id_don_n"]
    second_item_id = second_donation_data["items"][0]["id_nat"]
    assert (
        client.post(
            f"/api/v1/donations/natural/{second_donation_id}/validate",
            headers=headers,
        ).status_code
        == 200
    )
    assert (
        client.put(
            f"/api/v1/donations/natural/{second_donation_id}/items/{second_item_id}/reception",
            json={
                "received_quantity": 2,
                "received_state": "Good",
                "is_compliant": True,
            },
            headers=headers,
        ).status_code
        == 200
    )
    second_stock_in = client.post(
        f"/api/v1/donations/natural/{second_donation_id}/stock-in",
        headers=headers,
    )
    assert second_stock_in.status_code == 200
    assert UUID(second_stock_in.json()["items"][0]["id_stock"]) == stock_id

    repeated_stock_in = client.post(
        f"/api/v1/donations/natural/{second_donation_id}/stock-in",
        headers=headers,
    )
    assert repeated_stock_in.status_code == 400
    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == 6


def test_nat11_stock_in_uses_a_separate_stock_for_each_object_type(natural_client) -> None:
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat11_object_stock@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}
    object_type_ids = [
        _create_test_object_type(client, headers, "Couvertures"),
        _create_test_object_type(client, headers, "Manteaux"),
    ]

    donation = client.post(
        "/api/v1/donations/natural",
        json={
            "recovery_mode": "Deposit",
            "items": [
                {
                    "id_object": object_type_id,
                    "declared_quantity": 5,
                    "declared_state": "New",
                }
                for object_type_id in object_type_ids
            ],
        },
        headers=headers,
    )
    assert donation.status_code == 201
    donation_data = donation.json()
    donation_id = donation_data["id_don_n"]
    item_ids = [item["id_nat"] for item in donation_data["items"]]
    expected_quantity_by_object_id = {
        UUID(item["id_object"]): received_quantity
        for item, received_quantity in zip(
            donation_data["items"], (3, 2), strict=True
        )
    }
    assert (
        client.post(
            f"/api/v1/donations/natural/{donation_id}/validate",
            headers=headers,
        ).status_code
        == 200
    )

    for item_id, received_quantity in zip(item_ids, (3, 2), strict=True):
        reception = client.put(
            f"/api/v1/donations/natural/{donation_id}/items/{item_id}/reception",
            json={
                "received_quantity": received_quantity,
                "received_state": "Good",
                "is_compliant": True,
            },
            headers=headers,
        )
        assert reception.status_code == 200

    stock_in = client.post(
        f"/api/v1/donations/natural/{donation_id}/stock-in",
        headers=headers,
    )
    assert stock_in.status_code == 200
    stocked_items = stock_in.json()["items"]
    stock_ids_by_object_id = {
        UUID(item["id_object"]): UUID(item["id_stock"]) for item in stocked_items
    }
    assert len(stock_ids_by_object_id) == 2
    assert len(set(stock_ids_by_object_id.values())) == 2

    with test_session() as session:
        for object_type_id, stock_id in stock_ids_by_object_id.items():
            stock = session.get(Stock, stock_id)
            assert stock is not None
            assert stock.id_object == object_type_id
            assert stock.available_quantity == expected_quantity_by_object_id[object_type_id]


def test_stk01_lists_stock_items_with_filters_and_role_access(natural_client) -> None:
    client, test_session = natural_client
    admin_id, admin_token = _register_test_user(client, "stk01_admin@example.com")
    _assign_administrator_role(test_session, admin_id)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    rice_type_id = _create_test_object_type(client, admin_headers, "Riz")
    clothes_type_id = _create_test_object_type(client, admin_headers, "Vêtements")
    books_type_id = _create_test_object_type(client, admin_headers, "Livres")
    with test_session() as session:
        session.add_all(
            [
                Stock(
                    title="Sac de céréales",
                    id_object=UUID(rice_type_id),
                    available_quantity=Decimal("7"),
                    limit_alert=Decimal("2"),
                ),
                Stock(
                    title="Manteau",
                    id_object=UUID(clothes_type_id),
                    available_quantity=Decimal("3"),
                    limit_alert=Decimal("1"),
                ),
                Stock(
                    title="Livres",
                    id_object=UUID(books_type_id),
                    available_quantity=Decimal("0"),
                ),
            ]
        )
        session.commit()

    manager_id, manager_token = _register_test_user(client, "stk01_manager@example.com")
    volunteer_id, volunteer_token = _register_test_user(client, "stk01_volunteer@example.com")
    with test_session() as session:
        stock_role = Role(role_name="Stock_Manager")
        volunteer_role = Role(role_name="Volunteer")
        session.add_all([stock_role, volunteer_role])
        session.flush()
        session.add_all(
            [
                RoleAssignment(
                    id_user=manager_id,
                    id_role=stock_role.id_role,
                    assignment_type="assigned",
                ),
                RoleAssignment(
                    id_user=volunteer_id,
                    id_role=volunteer_role.id_role,
                    assignment_type="assigned",
                ),
            ]
        )
        session.commit()

    manager_headers = {"Authorization": f"Bearer {manager_token}"}
    volunteer_headers = {"Authorization": f"Bearer {volunteer_token}"}

    listed = client.get("/api/v1/stocks", headers=admin_headers)
    by_type = client.get(
        f"/api/v1/stocks?object_type_id={rice_type_id}",
        headers=admin_headers,
    )
    by_category = client.get(
        "/api/v1/stocks?category=Vêtements",
        headers=admin_headers,
    )
    by_search = client.get("/api/v1/stocks?search=céréales", headers=admin_headers)

    assert listed.status_code == 200
    assert len(listed.json()) == 3
    assert {item["object_type"] for item in listed.json()} == {
        "Riz",
        "Vêtements",
        "Livres",
    }
    assert next(
        item for item in listed.json() if item["object_type"] == "Livres"
    )["available_quantity"] == "0.00"
    assert len(by_type.json()) == 1
    assert len(by_category.json()) == 1
    assert by_category.json()[0]["category"] == "Vêtements"
    assert len(by_search.json()) == 1
    assert by_search.json()[0]["available_quantity"] == "7.00"
    assert client.get("/api/v1/stocks", headers=manager_headers).status_code == 200
    assert client.get("/api/v1/stocks", headers=volunteer_headers).status_code == 403
    assert (
        client.get(
            "/api/v1/stocks",
            headers={"Authorization": "Bearer invalid"},
        ).status_code
        == 401
    )


def test_stk02_creates_stock_for_object_type_and_rejects_duplicates(natural_client) -> None:
    client, test_session = natural_client
    admin_id, admin_token = _register_test_user(client, "stk02_admin@example.com")
    _assign_administrator_role(test_session, admin_id)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    object_type_id = _create_test_object_type(client, admin_headers, "Couvertures")

    manager_id, manager_token = _register_test_user(client, "stk02_manager@example.com")
    with test_session() as session:
        stock_role = Role(role_name="Stock_Manager")
        session.add(stock_role)
        session.flush()
        session.add(
            RoleAssignment(
                id_user=manager_id,
                id_role=stock_role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()
    manager_headers = {"Authorization": f"Bearer {manager_token}"}

    payload = {
        "id_object": object_type_id,
        "title": "Couverture",
        "limit_alert": 2,
    }
    created = client.post("/api/v1/stocks", json=payload, headers=manager_headers)

    assert created.status_code == 201
    stock_data = created.json()
    stock_id = UUID(stock_data["id_stock"])
    assert stock_data["id_object"] == object_type_id
    assert stock_data["title"] == "Couverture"
    assert stock_data["object_type"] == "Couvertures"
    assert stock_data["category"] == "Couvertures"
    assert stock_data["available_quantity"] == "0.00"
    assert stock_data["limit_alert"] == "2.00"

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.id_object == UUID(object_type_id)
        assert stock.available_quantity == Decimal("0")

    duplicate = client.post("/api/v1/stocks", json=payload, headers=manager_headers)
    assert duplicate.status_code == 409
    assert (
        client.post(
            "/api/v1/stocks",
            json={**payload, "id_object": str(uuid4())},
            headers=manager_headers,
        ).status_code
        == 404
    )
    with test_session() as session:
        assert len(session.scalars(select(Stock)).all()) == 1


def test_stk03_06_stock_detail_update_quantity_and_delete(natural_client) -> None:
    client, test_session = natural_client
    admin_id, admin_token = _register_test_user(client, "stk03_admin@example.com")
    _assign_administrator_role(test_session, admin_id)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    object_type_id = _create_test_object_type(client, admin_headers, "Couvertures")

    created = client.post(
        "/api/v1/stocks",
        json={
            "id_object": object_type_id,
            "title": "Couvertures hiver",
            "limit_alert": 3,
        },
        headers=admin_headers,
    )
    assert created.status_code == 201
    stock_id = created.json()["id_stock"]

    detail = client.get(f"/api/v1/stocks/{stock_id}", headers=admin_headers)
    assert detail.status_code == 200
    assert detail.json()["available_quantity"] == "0.00"

    updated = client.put(
        f"/api/v1/stocks/{stock_id}",
        json={"title": "Couvertures enfants", "limit_alert": 5},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Couvertures enfants"
    assert updated.json()["limit_alert"] == "5.00"

    adjusted = client.patch(
        f"/api/v1/stocks/{stock_id}/quantity",
        json={"quantity": "12.50", "reason": "Inventaire physique"},
        headers=admin_headers,
    )
    assert adjusted.status_code == 200
    assert adjusted.json()["available_quantity"] == "12.50"

    with test_session() as session:
        connection = session.connection()
        connection.exec_driver_sql(
            "CREATE TABLE distribution_lines (id_stock CHAR(32) NOT NULL)"
        )
        connection.exec_driver_sql(
            "INSERT INTO distribution_lines (id_stock) VALUES (?)",
            (UUID(stock_id).hex,),
        )
        session.commit()

    blocked_delete = client.delete(
        f"/api/v1/stocks/{stock_id}",
        headers=admin_headers,
    )
    assert blocked_delete.status_code == 409
    with test_session() as session:
        assert session.get(Stock, UUID(stock_id)) is not None
        session.connection().exec_driver_sql("DROP TABLE distribution_lines")

    missing = client.get(
        f"/api/v1/stocks/{uuid4()}",
        headers=admin_headers,
    )
    assert missing.status_code == 404

    deleted = client.delete(f"/api/v1/stocks/{stock_id}", headers=admin_headers)
    assert deleted.status_code == 204
    with test_session() as session:
        assert session.get(Stock, UUID(stock_id)) is None


def test_stk03_06_stock_error_cases_and_role_access(natural_client) -> None:
    client, test_session = natural_client
    admin_id, admin_token = _register_test_user(client, "stk_roles_admin@example.com")
    _assign_administrator_role(test_session, admin_id)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    manager_id, manager_token = _register_test_user(
        client,
        "stk_roles_manager@example.com",
    )
    _assign_stock_manager_role(test_session, manager_id)
    manager_headers = {"Authorization": f"Bearer {manager_token}"}

    volunteer_id, volunteer_token = _register_test_user(
        client,
        "stk_roles_volunteer@example.com",
    )
    with test_session() as session:
        volunteer_role = Role(role_name="Volunteer")
        session.add(volunteer_role)
        session.flush()
        session.add(
            RoleAssignment(
                id_user=volunteer_id,
                id_role=volunteer_role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()
    volunteer_headers = {"Authorization": f"Bearer {volunteer_token}"}

    blankets_id = _create_test_object_type(client, admin_headers, "Couvertures")
    books_id = _create_test_object_type(client, admin_headers, "Livres")

    blankets = client.post(
        "/api/v1/stocks",
        json={"id_object": blankets_id, "title": "Stock couvertures", "limit_alert": 4},
        headers=manager_headers,
    )
    books = client.post(
        "/api/v1/stocks",
        json={"id_object": books_id, "title": "Stock livres", "limit_alert": 2},
        headers=manager_headers,
    )
    assert blankets.status_code == 201
    assert books.status_code == 201
    blankets_id_stock = blankets.json()["id_stock"]
    books_id_stock = books.json()["id_stock"]

    assert (
        client.get(
            f"/api/v1/stocks/{blankets_id_stock}",
            headers={"Authorization": "Bearer invalid"},
        ).status_code
        == 401
    )
    assert (
        client.get(
            f"/api/v1/stocks/{blankets_id_stock}",
            headers=volunteer_headers,
        ).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/v1/stocks/{blankets_id_stock}",
            json={"title": "Couvertures hiver"},
            headers=volunteer_headers,
        ).status_code
        == 403
    )

    duplicate_update = client.put(
        f"/api/v1/stocks/{blankets_id_stock}",
        json={"id_object": books_id},
        headers=manager_headers,
    )
    assert duplicate_update.status_code == 409

    unknown_update = client.put(
        f"/api/v1/stocks/{blankets_id_stock}",
        json={"id_object": str(uuid4())},
        headers=manager_headers,
    )
    assert unknown_update.status_code == 404

    negative_adjustment = client.patch(
        f"/api/v1/stocks/{blankets_id_stock}/quantity",
        json={"quantity": "-1", "reason": "Correction erronée"},
        headers=manager_headers,
    )
    assert negative_adjustment.status_code == 422

    missing_adjustment = client.patch(
        f"/api/v1/stocks/{blankets_id_stock}/quantity",
        json={"reason": "Inventaire"},
        headers=manager_headers,
    )
    assert missing_adjustment.status_code == 422

    alias_adjustment = client.patch(
        f"/api/v1/stocks/{blankets_id_stock}/quantity",
        json={"available_quantity": "7.25", "motif": "Inventaire physique"},
        headers=manager_headers,
    )
    assert alias_adjustment.status_code == 200
    assert alias_adjustment.json()["available_quantity"] == "7.25"

    assert (
        client.delete(
            f"/api/v1/stocks/{blankets_id_stock}",
            headers=manager_headers,
        ).status_code
        == 403
    )
    assert (
        client.delete(
            f"/api/v1/stocks/{blankets_id_stock}",
            headers=volunteer_headers,
        ).status_code
        == 403
    )
    assert (
        client.delete(
            f"/api/v1/stocks/{blankets_id_stock}",
            headers=admin_headers,
        ).status_code
        == 204
    )
    assert (
        client.delete(
            f"/api/v1/stocks/{blankets_id_stock}",
            headers=admin_headers,
        ).status_code
        == 404
    )

    remaining = client.get("/api/v1/stocks", headers=manager_headers)
    assert remaining.status_code == 200
    assert len(remaining.json()) == 1
    assert remaining.json()[0]["id_stock"] == books_id_stock


def test_stk05_reason_is_required_and_quantity_is_persisted(natural_client) -> None:
    client, test_session = natural_client
    admin_id, admin_token = _register_test_user(client, "stk_adjust_admin@example.com")
    _assign_administrator_role(test_session, admin_id)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    object_type_id = _create_test_object_type(client, admin_headers, "Aliments")

    created = client.post(
        "/api/v1/stocks",
        json={
            "id_object": object_type_id,
            "title": "Réserve alimentaire",
            "limit_alert": 10,
        },
        headers=admin_headers,
    )
    assert created.status_code == 201
    stock_id = created.json()["id_stock"]

    missing_reason = client.patch(
        f"/api/v1/stocks/{stock_id}/quantity",
        json={"quantity": "20"},
        headers=admin_headers,
    )
    assert missing_reason.status_code == 422

    corrected = client.patch(
        f"/api/v1/stocks/{stock_id}/quantity",
        json={"quantity": "18.50", "reason": "Perte constatée"},
        headers=admin_headers,
    )
    assert corrected.status_code == 200

    with test_session() as session:
        stock = session.get(Stock, UUID(stock_id))
        assert stock is not None
        assert stock.available_quantity == Decimal("18.50")

    detail = client.get(f"/api/v1/stocks/{stock_id}", headers=admin_headers)
    assert detail.status_code == 200
    assert detail.json()["available_quantity"] == "18.50"


# ============================================================
# TESTS IMAGES (NAT-03 et NAT-19)
# ============================================================


@patch("app.modules.natural_donations.service.convert_image_to_webp")
@patch("app.modules.natural_donations.service.supabase_admin")
def test_nat03_upload_item_image_success(
    mock_supabase,
    mock_convert,
    natural_client,
) -> None:
    """NAT-03 : Upload réussi d'une image d'article."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat_img1@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, id_nat = _create_natural_don_with_item(client, test_session, headers)

    mock_convert.return_value = b"fake_webp"
    fake_url = "https://mock.supabase.co/storage/v1/object/public/natural_donations/cover.webp"
    mock_supabase.storage.from_().get_public_url.return_value = fake_url

    response = client.post(
        f"/api/v1/donations/natural/{id_don_n}/items/{id_nat}/image",
        files={"image": ("test.png", b"fake_png", "image/png")},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["image_url"] == fake_url
    mock_convert.assert_called_once()
    mock_supabase.storage.from_().upload.assert_called_once()

    with test_session() as session:
        item = session.get(NaturalDonItem, (UUID(id_don_n), UUID(id_nat)))
        assert item.image_url == fake_url


@patch("app.modules.natural_donations.service.convert_image_to_webp")
@patch("app.modules.natural_donations.service.supabase_admin")
def test_nat03_upload_fails_if_image_exists(
    mock_supabase,
    mock_convert,
    natural_client,
) -> None:
    """NAT-03 : Échoue avec 409 si une image existe déjà."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat_img2@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, id_nat = _create_natural_don_with_item(client, test_session, headers)

    with test_session() as session:
        item = session.get(NaturalDonItem, (UUID(id_don_n), UUID(id_nat)))
        item.image_url = "https://existing.url/image.webp"
        session.commit()

    response = client.post(
        f"/api/v1/donations/natural/{id_don_n}/items/{id_nat}/image",
        files={"image": ("test.png", b"fake_png", "image/png")},
        headers=headers,
    )

    assert response.status_code == 409
    assert "existe déjà" in response.json()["detail"]


def test_nat03_rejects_non_image(natural_client) -> None:
    """NAT-03 : Rejette un fichier non-image."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat_img3@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, id_nat = _create_natural_don_with_item(client, test_session, headers)

    response = client.post(
        f"/api/v1/donations/natural/{id_don_n}/items/{id_nat}/image",
        files={"image": ("test.txt", b"not_an_image", "text/plain")},
        headers=headers,
    )

    assert response.status_code == 400
    assert "n'est pas une image" in response.json()["detail"]


def test_nat03_rejects_non_owner(natural_client) -> None:
    """NAT-03 : Seul le propriétaire du don peut uploader une image."""
    client, test_session = natural_client

    admin_id, admin_token = _register_test_user(client, "nat_admin@example.com")
    _assign_administrator_role(test_session, admin_id)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    id_don_n, id_nat = _create_natural_don_with_item(client, test_session, admin_headers)

    _, other_token = _register_test_user(client, "nat_other@example.com")
    other_headers = {"Authorization": f"Bearer {other_token}"}

    response = client.post(
        f"/api/v1/donations/natural/{id_don_n}/items/{id_nat}/image",
        files={"image": ("test.png", b"fake", "image/png")},
        headers=other_headers,
    )

    assert response.status_code == 409
    assert "propriétaire" in response.json()["detail"]


# ============================================================
# NAT-19 : Remplacement de l'image
# ============================================================


@patch("app.modules.natural_donations.service.convert_image_to_webp")
@patch("app.modules.natural_donations.service.supabase_admin")
def test_nat19_replace_item_image(
    mock_supabase,
    mock_convert,
    natural_client,
) -> None:
    """NAT-19 : Remplace l'image d'un article."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat_img4@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, id_nat = _create_natural_don_with_item(client, test_session, headers)

    with test_session() as session:
        item = session.get(NaturalDonItem, (UUID(id_don_n), UUID(id_nat)))
        item.image_url = "https://old.url/cover.webp"
        session.commit()

    mock_convert.return_value = b"fake_webp"
    new_url = "https://mock.supabase.co/storage/v1/object/public/natural_donations/new.webp"
    mock_supabase.storage.from_().get_public_url.return_value = new_url

    response = client.patch(
        f"/api/v1/donations/natural/{id_don_n}/items/{id_nat}/image",
        files={"image": ("test.png", b"new_png_bytes", "image/png")},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["image_url"] == new_url

    with test_session() as session:
        item = session.get(NaturalDonItem, (UUID(id_don_n), UUID(id_nat)))
        assert item.image_url == new_url


def test_nat19_fails_if_item_not_found(natural_client) -> None:
    """NAT-19 : 404 si l'item n'existe pas."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat_img5@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, _ = _create_natural_don_with_item(client, test_session, headers)
    fake_item_id = uuid4()

    response = client.patch(
        f"/api/v1/donations/natural/{id_don_n}/items/{fake_item_id}/image",
        files={"image": ("test.png", b"fake", "image/png")},
        headers=headers,
    )

    assert response.status_code == 404


def test_nat19_fails_if_donation_not_found(natural_client) -> None:
    """NAT-19 : 404 si le don n'existe pas."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat_img6@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    fake_don_id = uuid4()
    fake_item_id = uuid4()

    response = client.patch(
        f"/api/v1/donations/natural/{fake_don_id}/items/{fake_item_id}/image",
        files={"image": ("test.png", b"fake", "image/png")},
        headers=headers,
    )

    assert response.status_code == 404


def test_nat19_rejects_non_image(natural_client) -> None:
    """NAT-19 : Rejette un fichier non-image."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "nat_img7@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    id_don_n, id_nat = _create_natural_don_with_item(client, test_session, headers)

    response = client.patch(
        f"/api/v1/donations/natural/{id_don_n}/items/{id_nat}/image",
        files={"image": ("test.txt", b"not_an_image", "text/plain")},
        headers=headers,
    )

    assert response.status_code == 400
    assert "n'est pas une image" in response.json()["detail"]


# ============================================================
# TESTS COLLECTES (NAT-12, NAT-13 et NAT-14)
# ============================================================


def _create_planned_collect(client: TestClient, headers: dict) -> tuple[str, str]:
    """Crée un don naturel validé avec une collecte planifiée."""
    obj_id = _create_test_object_type(client, headers, f"Objet {uuid4().hex[:4]}")

    don_res = client.post(
        "/api/v1/donations/natural",
        json={
            "recovery_mode": "Collect",
            "items": [
                {
                    "id_object": obj_id,
                    "declared_quantity": 1,
                    "declared_state": "New",
                }
            ],
        },
        headers=headers,
    )
    assert don_res.status_code == 201
    don_id = don_res.json()["id_don_n"]

    validate_res = client.post(
        f"/api/v1/donations/natural/{don_id}/validate",
        headers=headers,
    )
    assert validate_res.status_code == 200

    plan_res = client.post(
        f"/api/v1/donations/natural/{don_id}/collects",
        json={
            "planned_at": "2026-12-01T10:00:00Z",
            "collection_address": "Adresse initiale",
        },
        headers=headers,
    )
    assert plan_res.status_code == 200

    return don_id, plan_res.json()["id_collect"]


def test_nat12_list_collects(natural_client) -> None:
    """NAT-12 : Liste les collectes planifiées."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_nat12@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    _, collect_id = _create_planned_collect(client, headers)

    response = client.get("/api/v1/collects", headers=headers)

    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert any(item["id_collect"] == collect_id for item in response.json())


def test_nat13_update_collect(natural_client) -> None:
    """NAT-13 : Modifie la date et le lieu d'une collecte."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_nat13@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    _, collect_id = _create_planned_collect(client, headers)

    response = client.patch(
        f"/api/v1/collects/{collect_id}",
        json={
            "planned_at": "2026-12-02T14:00:00Z",
            "place": "Nouvelle adresse NAT-13",
        },
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["id_collect"] == collect_id
    assert response.json()["place"] == "Nouvelle adresse NAT-13"
    assert response.json()["planned_at"].startswith("2026-12-02T14:00:00")


def test_nat14_confirm_collect(natural_client) -> None:
    """NAT-14 : Confirme une collecte et met le don en stock."""
    client, test_session = natural_client
    admin_id, token = _register_test_user(client, "admin_nat14@example.com")
    _assign_administrator_role(test_session, admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    _, collect_id = _create_planned_collect(client, headers)

    response = client.post(f"/api/v1/collects/{collect_id}/confirm", headers=headers)

    assert response.status_code == 200
    assert response.json()["status"] == "In_Stock"
    if "items" in response.json() and response.json()["items"]:
        items = response.json()["items"]
        assert len(items) >= 1
    assert response.json()["received_by"] == str(admin_id)
