"""Link stock rows to object types."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "20261221_01"
down_revision: str | None = "20261126_01"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("stocks", sa.Column("id_object", sa.Uuid(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "stocks_id_object_fkey",
        "stocks",
        "object_types",
        ["id_object"],
        ["id_object"],
        ondelete="SET NULL",
    )
    op.create_unique_constraint("uq_stocks_id_object", "stocks", ["id_object"])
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
    op.drop_constraint("uq_stocks_id_object", "stocks", type_="unique")
    op.drop_constraint("stocks_id_object_fkey", "stocks", type_="foreignkey")
    op.drop_column("stocks", "id_object")
