"""SQLAlchemy engine + session setup.

SQLite is used for development (one file, nothing to install). To move to
PostgreSQL later, only DATABASE_URL in `.env` has to change, e.g.
    postgresql+psycopg2://user:password@localhost/guardiangaze
"""

from __future__ import annotations

import logging
from collections.abc import Iterator

from sqlalchemy import create_engine, event, inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings

log = logging.getLogger("guardiangaze.db")

_is_sqlite = settings.database_url.startswith("sqlite")

engine: Engine = create_engine(
    settings.database_url,
    # Camera worker threads and FastAPI threads both use the DB.
    connect_args={"check_same_thread": False} if _is_sqlite else {},
    pool_pre_ping=True,
)

if _is_sqlite:

    @event.listens_for(engine, "connect")
    def _enable_sqlite_foreign_keys(dbapi_connection, _record) -> None:  # noqa: ANN001
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_session() -> Iterator[Session]:
    """FastAPI dependency: one session per request."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def _add_missing_columns() -> None:
    """Tiny migration: create_all() never alters existing tables, so add new columns here."""
    inspector = inspect(engine)
    if "cameras" in inspector.get_table_names():
        columns = {c["name"] for c in inspector.get_columns("cameras")}
        if "display_name" not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE cameras ADD COLUMN display_name VARCHAR(120)"))
            log.info("Added cameras.display_name column")


def init_db() -> None:
    """Create any missing tables (safe to call on every startup)."""
    from app.db import models  # noqa: F401  (registers the tables on Base)

    Base.metadata.create_all(bind=engine)
    _add_missing_columns()
    log.info("Database ready: %s", settings.database_url.split("@")[-1])
