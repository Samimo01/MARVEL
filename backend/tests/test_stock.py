"""Tests du module stock (STK-01 à STK-08)."""

from collections.abc import Iterator
from decimal import Decimal
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import String, create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.modules.auth.cookies import ACCESS_TOKEN_COOKIE
from app.modules.auth.models import (
    RefreshToken,
    RevokedToken,
    Role,
    RoleAssignment,
    User,
)
from app.modules.distributions.models import Distribution, DistributionLine
from app.modules.natural_donations.models import (
    NaturalDon,
    NaturalDonItem,
    ObjectType,
)
from app.modules.requests.models import BeneficiaryFile, HelpRequest
from app.modules.stock.models import Stock

# ============================================================
# FIXTURE
# ============================================================


@pytest.fixture()
def stock_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    """Base SQLite isolée pour les tests du module stock."""

    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        "test-jwt-secret-for-tests-at-least-32-bytes",
    )
    monkeypatch.setattr(settings, "access_token_expire_minutes", 30 * 24 * 60)

    # Les ENUM PostgreSQL → String pour SQLite
    for col in (
        HelpRequest.__table__.c.status,
        BeneficiaryFile.__table__.c.status,
        Distribution.__table__.c.status,
    ):
        monkeypatch.setattr(col, "type", String())
        monkeypatch.setattr(col, "server_default", None)

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def register_sqlite_functions(dbapi_connection, connection_record):
        dbapi_connection.create_function("gen_random_uuid", 0, lambda: uuid4().hex)

    test_tables = [
        User.__table__,
        Role.__table__,
        RoleAssignment.__table__,
        RevokedToken.__table__,
        RefreshToken.__table__,
        ObjectType.__table__,
        NaturalDon.__table__,
        NaturalDonItem.__table__,
        HelpRequest.__table__,
        BeneficiaryFile.__table__,
        Stock.__table__,
        Distribution.__table__,
        DistributionLine.__table__,
    ]

    Base.metadata.create_all(engine, tables=test_tables)
    test_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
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
    assert response.status_code == 201, response.text
    token = response.cookies.get(ACCESS_TOKEN_COOKIE)
    assert token
    return UUID(response.json()["id_user"]), token


def _assign_role(test_session, user_id: UUID, role_name: str) -> None:
    with test_session() as session:
        role = session.scalar(select(Role).where(Role.role_name == role_name))
        if role is None:
            role = Role(role_name=role_name)
            session.add(role)
            session.flush()
        session.add(
            RoleAssignment(
                id_user=user_id,
                id_role=role.id_role,
                assignment_type="assigned",
            )
        )
        session.commit()


def _create_object_type(
    test_session,
    *,
    name: str = "Test ObjectType",
    is_active: bool = True,
) -> UUID:
    with test_session() as session:
        obj = ObjectType(name=name, is_active=is_active)
        session.add(obj)
        session.commit()
        return obj.id_object


def _create_stock(
    test_session,
    *,
    title: str = "Stock de test",
    quantity: Decimal = Decimal("100.00"),
    limit_alert: Decimal | None = Decimal("10.00"),
    object_type_id: UUID | None = None,
) -> UUID:
    with test_session() as session:
        stock = Stock(
            title=title,
            available_quantity=quantity,
            limit_alert=limit_alert,
            id_object=object_type_id,
        )
        session.add(stock)
        session.commit()
        return stock.id_stock


def _create_natural_don(test_session, user_id: UUID) -> UUID:
    with test_session() as session:
        don = NaturalDon(id_user=user_id, status="In_Stock")
        session.add(don)
        session.commit()
        return don.id_don_n


def _create_natural_don_item(
    test_session,
    donation_id: UUID,
    *,
    stock_id: UUID | None = None,
    description: str = "Article test",
    quantity: Decimal = Decimal("5.00"),
) -> UUID:
    with test_session() as session:
        item = NaturalDonItem(
            id_don_n=donation_id,
            description=description,
            declared_quantity=quantity,
            id_stock=stock_id,
        )
        session.add(item)
        session.commit()
        return item.id_nat


def _create_distribution_with_stock(
    test_session,
    user_id: UUID,
    stock_id: UUID,
) -> UUID:
    """Crée une distribution Planned qui référence le stock (pour STK-06)."""
    with test_session() as session:
        help_request = HelpRequest(id_user_request=user_id)
        session.add(help_request)
        session.flush()

        beneficiary_file = BeneficiaryFile(
            id_help_req=help_request.id_help_req,
            status="activated",
        )
        session.add(beneficiary_file)
        session.flush()

        distribution = Distribution(
            id_ben_file=beneficiary_file.id_ben_file,
            status="Planned",
        )
        session.add(distribution)
        session.flush()

        # ⬇️ Utiliser l'attribut Python réel (id_distribution)
        distribution_id = distribution.id_distribution

        # ⬇️ DistributionLine : utiliser l'attribut Python réel
        #    (vérifiez le nom dans app/modules/distributions/models.py)
        line = DistributionLine(
            id_distribution=distribution_id,  # ⬅️ attribut Python (pas id_distrib)
            id_distribution_line=uuid4(),  # ⬅️ attribut Python (pas id_distrib_n)
            quantity=Decimal("5.00"),
            id_stock=stock_id,
        )
        session.add(line)
        session.commit()
        return distribution_id


# ============================================================
# STK-01 : LISTER LES STOCKS
# ============================================================


def test_stk01_lists_all_stocks(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk01_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    _create_stock(test_session, title="Stock A")
    _create_stock(test_session, title="Stock B")

    response = client.get("/api/v1/stocks", headers=headers)

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    titles = {item["title"] for item in data}
    assert titles == {"Stock A", "Stock B"}


def test_stk01_filters_by_search(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk01_search@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    _create_stock(test_session, title="Riz blanc")
    _create_stock(test_session, title="Huile d'olive")

    response = client.get(
        "/api/v1/stocks",
        params={"search": "Riz"},
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["title"] == "Riz blanc"


def test_stk01_filters_by_object_type(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk01_objtype@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    obj_a = _create_object_type(test_session, name="Céréales")
    obj_b = _create_object_type(test_session, name="Boissons")

    _create_stock(test_session, title="Stock A", object_type_id=obj_a)
    _create_stock(test_session, title="Stock B", object_type_id=obj_b)

    response = client.get(
        "/api/v1/stocks",
        params={"object_type_id": str(obj_a)},
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["title"] == "Stock A"


def test_stk01_requires_staff_role(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk01_volunteer@example.com")
    _assign_role(test_session, user_id, "Volunteer")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/v1/stocks", headers=headers)

    assert response.status_code == 403


def test_stk01_requires_authentication(stock_client) -> None:
    client, _ = stock_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get("/api/v1/stocks")

    assert response.status_code == 401


# ============================================================
# STK-02 : CRÉER UN STOCK
# ============================================================


def test_stk02_creates_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk02_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    object_type_id = _create_object_type(test_session, name="Céréales")

    response = client.post(
        "/api/v1/stocks",
        json={
            "id_object": str(object_type_id),
            "title": "Stock Céréales",
            "limit_alert": "10.00",
        },
        headers=headers,
    )

    assert response.status_code == 201, response.text
    data = response.json()
    assert data["id_object"] == str(object_type_id)
    assert data["title"] == "Stock Céréales"
    assert data["available_quantity"] == "0.00"
    assert data["limit_alert"] == "10.00"
    assert data["object_type"] == "Céréales"


def test_stk02_rejects_unknown_object_type(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk02_unknown@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.post(
        "/api/v1/stocks",
        json={"id_object": str(uuid4()), "title": "Stock X"},
        headers=headers,
    )

    assert response.status_code == 404


def test_stk02_rejects_duplicate_object_type(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk02_dup@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    object_type_id = _create_object_type(test_session, name="Céréales")

    first = client.post(
        "/api/v1/stocks",
        json={"id_object": str(object_type_id), "title": "Stock 1"},
        headers=headers,
    )
    assert first.status_code == 201

    second = client.post(
        "/api/v1/stocks",
        json={"id_object": str(object_type_id), "title": "Stock 2"},
        headers=headers,
    )
    assert second.status_code == 409


def test_stk02_rejects_missing_fields(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk02_missing@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.post(
        "/api/v1/stocks",
        json={"title": "Sans id_object"},
        headers=headers,
    )

    assert response.status_code == 422


# ============================================================
# STK-03 : DÉTAIL D'UN STOCK
# ============================================================


def test_stk03_returns_stock_detail(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk03_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session, title="Stock Detail")

    response = client.get(f"/api/v1/stocks/{stock_id}", headers=headers)

    assert response.status_code == 200
    data = response.json()
    assert data["id_stock"] == str(stock_id)
    assert data["title"] == "Stock Detail"


def test_stk03_returns_404_for_unknown_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk03_missing@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get(f"/api/v1/stocks/{uuid4()}", headers=headers)

    assert response.status_code == 404


# ============================================================
# STK-04 : MODIFIER UN STOCK
# ============================================================


def test_stk04_updates_stock_title(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk04_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session, title="Ancien titre")

    response = client.put(
        f"/api/v1/stocks/{stock_id}",
        json={"title": "Nouveau titre", "limit_alert": "25.00"},
        headers=headers,
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["title"] == "Nouveau titre"
    assert data["limit_alert"] == "25.00"


def test_stk04_rejects_unknown_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk04_missing@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.put(
        f"/api/v1/stocks/{uuid4()}",
        json={"title": "X"},
        headers=headers,
    )

    assert response.status_code == 404


def test_stk04_rejects_object_type_change_to_duplicate(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk04_dup@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    obj_a = _create_object_type(test_session, name="Type A")
    obj_b = _create_object_type(test_session, name="Type B")
    _create_stock(test_session, title="Stock A", object_type_id=obj_a)
    stock_b = _create_stock(test_session, title="Stock B", object_type_id=obj_b)

    response = client.put(
        f"/api/v1/stocks/{stock_b}",
        json={"id_object": str(obj_a)},
        headers=headers,
    )

    assert response.status_code == 409


# ============================================================
# STK-05 : AJUSTER LA QUANTITÉ
# ============================================================


def test_stk05_adjusts_quantity(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk05_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session, quantity=Decimal("100.00"))

    response = client.patch(
        f"/api/v1/stocks/{stock_id}/quantity",
        json={"quantity": "250.00", "reason": "Inventaire"},
        headers=headers,
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["available_quantity"] == "250.00"

    with test_session() as session:
        stock = session.get(Stock, stock_id)
        assert stock is not None
        assert stock.available_quantity == Decimal("250.00")


def test_stk05_accepts_aliases_for_quantity(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk05_alias@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session, quantity=Decimal("50.00"))

    response = client.patch(
        f"/api/v1/stocks/{stock_id}/quantity",
        json={"available_quantity": "75.00", "motif": "Correction"},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["available_quantity"] == "75.00"


def test_stk05_rejects_missing_quantity(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk05_missing@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)

    response = client.patch(
        f"/api/v1/stocks/{stock_id}/quantity",
        json={"reason": "Inventaire"},
        headers=headers,
    )

    assert response.status_code == 422


def test_stk05_rejects_negative_quantity(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk05_negative@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)

    response = client.patch(
        f"/api/v1/stocks/{stock_id}/quantity",
        json={"quantity": "-10", "reason": "Test"},
        headers=headers,
    )

    assert response.status_code == 422


def test_stk05_rejects_unknown_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk05_unknown@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.patch(
        f"/api/v1/stocks/{uuid4()}/quantity",
        json={"quantity": "10", "reason": "Test"},
        headers=headers,
    )

    assert response.status_code == 404


# ============================================================
# STK-06 : SUPPRIMER UN STOCK
# ============================================================


def test_stk06_deletes_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk06_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)

    response = client.delete(f"/api/v1/stocks/{stock_id}", headers=headers)

    assert response.status_code == 204

    with test_session() as session:
        assert session.get(Stock, stock_id) is None


def test_stk06_rejects_stock_in_use(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk06_inuse@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)
    _create_distribution_with_stock(test_session, user_id, stock_id)

    response = client.delete(f"/api/v1/stocks/{stock_id}", headers=headers)

    assert response.status_code == 409


def test_stk06_requires_administrator(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk06_manager@example.com")
    _assign_role(test_session, user_id, "Stock_Manager")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)

    response = client.delete(f"/api/v1/stocks/{stock_id}", headers=headers)

    assert response.status_code == 403


def test_stk06_returns_404_for_unknown_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk06_unknown@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.delete(f"/api/v1/stocks/{uuid4()}", headers=headers)

    assert response.status_code == 404


# ============================================================
# STK-07 : LISTER LES ITEMS D'UN STOCK
# ============================================================


def test_stk07_lists_items_in_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk07_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)
    donation_id = _create_natural_don(test_session, user_id)

    item_1 = _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=stock_id,
        description="Riz",
    )
    item_2 = _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=stock_id,
        description="Huile",
    )
    item_3 = _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=None,
        description="Non rangé",
    )

    response = client.get(f"/api/v1/stocks/{stock_id}/items", headers=headers)

    assert response.status_code == 200, response.text
    data = response.json()
    assert len(data) == 2
    ids = {item["id_nat"] for item in data}
    assert ids == {str(item_1), str(item_2)}
    assert str(item_3) not in ids


def test_stk07_applies_search_filter(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk07_search@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)
    donation_id = _create_natural_don(test_session, user_id)

    _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=stock_id,
        description="Riz blanc",
    )
    _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=stock_id,
        description="Huile d'olive",
    )

    response = client.get(
        f"/api/v1/stocks/{stock_id}/items",
        params={"search": "Riz"},
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert "Riz" in data[0]["description"]


def test_stk07_returns_404_for_unknown_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk07_unknown@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get(f"/api/v1/stocks/{uuid4()}/items", headers=headers)

    assert response.status_code == 404


def test_stk07_requires_staff_role(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk07_volunteer@example.com")
    _assign_role(test_session, user_id, "Volunteer")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)

    response = client.get(f"/api/v1/stocks/{stock_id}/items", headers=headers)

    assert response.status_code == 403


def test_stk07_requires_authentication(stock_client) -> None:
    client, _ = stock_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.get(f"/api/v1/stocks/{uuid4()}/items")

    assert response.status_code == 401


# ============================================================
# STK-08 : ANNULER UN RANGEMENT
# ============================================================


def test_stk08_unstock_removes_item_from_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk08_ok@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    stock_id = _create_stock(test_session)
    donation_id = _create_natural_don(test_session, user_id)
    item_id = _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=stock_id,
        description="Riz",
    )

    response = client.post(
        f"/api/v1/donations/natural/{donation_id}/items/{item_id}/unstock",
        headers=headers,
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["id_nat"] == str(item_id)
    assert data["id_stock"] is None

    with test_session() as session:
        item = session.get(NaturalDonItem, (donation_id, item_id))
        assert item is not None
        assert item.id_stock is None


def test_stk08_returns_404_for_unknown_item(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk08_missing@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    donation_id = _create_natural_don(test_session, user_id)

    response = client.post(
        f"/api/v1/donations/natural/{donation_id}/items/{uuid4()}/unstock",
        headers=headers,
    )

    assert response.status_code == 404


def test_stk08_rejects_item_not_in_stock(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk08_notinstock@example.com")
    _assign_role(test_session, user_id, "Administrator")
    headers = {"Authorization": f"Bearer {token}"}

    donation_id = _create_natural_don(test_session, user_id)
    item_id = _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=None,
        description="Non rangé",
    )

    response = client.post(
        f"/api/v1/donations/natural/{donation_id}/items/{item_id}/unstock",
        headers=headers,
    )

    assert response.status_code == 409


def test_stk08_requires_staff_role(stock_client) -> None:
    client, test_session = stock_client

    user_id, token = _register_test_user(client, "stk08_volunteer@example.com")
    _assign_role(test_session, user_id, "Volunteer")
    headers = {"Authorization": f"Bearer {token}"}

    donation_id = _create_natural_don(test_session, user_id)
    item_id = _create_natural_don_item(
        test_session,
        donation_id,
        stock_id=_create_stock(test_session),
    )

    response = client.post(
        f"/api/v1/donations/natural/{donation_id}/items/{item_id}/unstock",
        headers=headers,
    )

    assert response.status_code == 403


def test_stk08_requires_authentication(stock_client) -> None:
    client, _ = stock_client
    client.cookies.delete(ACCESS_TOKEN_COOKIE)

    response = client.post(f"/api/v1/donations/natural/{uuid4()}/items/{uuid4()}/unstock")

    assert response.status_code == 401
