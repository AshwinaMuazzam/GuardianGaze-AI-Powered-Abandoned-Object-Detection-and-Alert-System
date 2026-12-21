"""First-run data: creates the first admin account from `.env`."""

from __future__ import annotations

import logging

from sqlalchemy import select

from app.config import settings
from app.db.database import SessionLocal
from app.db.models import ROLE_ADMIN, User
from app.db.security import hash_password

log = logging.getLogger("guardiangaze.db")


def seed_admin() -> None:
    """Create the admin from ADMIN_EMAIL / ADMIN_PASSWORD if it doesn't exist yet.

    An existing account is never overwritten, so changing the password later
    (once the admin screen exists) is not undone by a restart.
    """
    email = settings.admin_email.strip().lower()
    if not email or not settings.admin_password:
        log.warning("ADMIN_EMAIL / ADMIN_PASSWORD not set in .env - no admin created.")
        return

    with SessionLocal() as session:
        existing = session.scalar(select(User).where(User.email == email))
        if existing is not None:
            return
        session.add(
            User(
                name=settings.admin_name,
                email=email,
                password_hash=hash_password(settings.admin_password),
                role=ROLE_ADMIN,
            )
        )
        session.commit()
        log.info("Created first admin account: %s", email)
