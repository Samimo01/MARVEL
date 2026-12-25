"""Link stock rows to object types."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "20261221_01"
down_revision: str | None = "20261126_01"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())

    # Add the column only if it does not already exist.
    columns = {column["name"] for column in inspector.get_columns("stocks")}

    if "id_object" not in columns:
        op.add_column(
            "stocks",
            sa.Column("id_object", sa.Uuid(as_uuid=True), nullable=True),
        )

    # Add the foreign key only if it does not already exist.
    foreign_keys = inspector.get_foreign_keys("stocks")

    has_foreign_key = any(
        fk.get("name") == "stocks_id_object_fkey"
        or (
            fk.get("constrained_columns") == ["id_object"]
            and fk.get("referred_table") == "object_types"
            and fk.get("referred_columns") == ["id_object"]
        )
        for fk in foreign_keys
    )

    if not has_foreign_key:
        op.create_foreign_key(
            "stocks_id_object_fkey",
            "stocks",
            "object_types",
            ["id_object"],
            ["id_object"],
            ondelete="SET NULL",
        )

    # Add the unique constraint only if it does not already exist.
    unique_constraints = inspector.get_unique_constraints("stocks")

    has_unique_constraint = any(
        constraint.get("name") == "uq_stocks_id_object"
        or constraint.get("column_names") == ["id_object"]
        for constraint in unique_constraints
    )

    if not has_unique_constraint:
        op.create_unique_constraint(
            "uq_stocks_id_object",
            "stocks",
            ["id_object"],
        )

    # Link stock rows to matching object types when the relationship is unambiguous.
    op.execute(
        """
        WITH unique_stock_titles AS (
            SELECT title
            FROM stocks
            GROUP BY title
            HAVING COUNT(*) = 1
        ),
        unique_object_names AS (
            SELECT name
            FROM object_types
            GROUP BY name
            HAVING COUNT(*) = 1
        )
        UPDATE stocks AS s
        SET id_object = o.id_object
        FROM object_types AS o
        JOIN unique_stock_titles AS st ON st.title = o.name
        JOIN unique_object_names AS oname ON oname.name = o.name
        WHERE s.title = o.name
        """
    )


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())

    # Remove the unique constraint if it exists.
    unique_constraints = inspector.get_unique_constraints("stocks")

    for constraint in unique_constraints:
        if (
            constraint.get("name") == "uq_stocks_id_object"
            or constraint.get("column_names") == ["id_object"]
        ):
            op.drop_constraint(
                constraint["name"],
                "stocks",
                type_="unique",
            )
            break

    # Remove the foreign key if it exists.
    foreign_keys = inspector.get_foreign_keys("stocks")

    for foreign_key in foreign_keys:
        if (
            foreign_key.get("name") == "stocks_id_object_fkey"
            or (
                foreign_key.get("constrained_columns") == ["id_object"]
                and foreign_key.get("referred_table") == "object_types"
                and foreign_key.get("referred_columns") == ["id_object"]
            )
        ):
            op.drop_constraint(
                foreign_key["name"],
                "stocks",
                type_="foreignkey",
            )
            break

    # Remove the column if it exists.
    columns = {column["name"] for column in inspector.get_columns("stocks")}

    if "id_object" in columns:
        op.drop_column("stocks", "id_object")
