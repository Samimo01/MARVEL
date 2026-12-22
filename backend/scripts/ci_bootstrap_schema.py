"""Prépare une base PostgreSQL vide pour tester les migrations Alembic en CI.

Les migrations du dépôt ne créent que `revoked_tokens` et `refresh_tokens` : le reste du
schéma (tables, types ENUM) a été créé à la main dans Supabase et n'est pas versionné.
Ce script reconstruit ce schéma de base à partir des modèles SQLAlchemy, SAUF les tables
gérées par Alembic, afin que `alembic upgrade head` puis `alembic check` puissent s'exécuter.

Usage (depuis backend/, avec DATABASE_URL pointant vers une base JETABLE) :
    python scripts/ci_bootstrap_schema.py
"""

import importlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy.dialects.postgresql import ENUM  # noqa: E402

from app.database import Base, engine  # noqa: E402
from app.modules import MODULES  # noqa: E402

ALEMBIC_MANAGED_TABLES = {"revoked_tokens", "refresh_tokens"}


def main() -> None:
    enums: dict[str, ENUM] = {}
    for module_name in MODULES:
        module = importlib.import_module(f"app.modules.{module_name}.models")
        for obj in vars(module).values():
            if isinstance(obj, ENUM) and obj.name:
                enums[obj.name] = obj

    tables = [t for name, t in Base.metadata.tables.items() if name not in ALEMBIC_MANAGED_TABLES]

    with engine.begin() as connection:
        for enum in enums.values():
            enum.create(connection, checkfirst=True)
        Base.metadata.create_all(connection, tables=tables)

    print(f"Schéma de base créé : {len(enums)} types ENUM, {len(tables)} tables.")


if __name__ == "__main__":
    main()
