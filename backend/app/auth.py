"""Login tokens (JWT) and role checks used by the API routes."""

from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.config import settings
from app.db.database import get_session
from app.db.models import ROLE_ADMIN, User

_ALGORITHM = "HS256"
_bearer = HTTPBearer(auto_error=False)

# Short-lived "tickets" let a browser open a video <img> or a WebSocket, which cannot
# send an Authorization header. A ticket works for ONE scope only: "alerts" or
# "camera:camera01".
TICKET_SECONDS = 300
_SCOPE = re.compile(r"^(alerts|camera:camera\d{2,})$")


def is_valid_scope(scope: str) -> bool:
    return bool(_SCOPE.match(scope))


def create_ticket(user: User, scope: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "typ": "ticket",
        "scope": scope,
        "iat": now,
        "exp": now + timedelta(seconds=TICKET_SECONDS),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=_ALGORITHM)


def verify_ticket(token: str | None, scope: str) -> bool:
    if not token:
        return False
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[_ALGORITHM])
    except jwt.PyJWTError:
        return False
    return payload.get("typ") == "ticket" and payload.get("scope") == scope


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=_ALGORITHM)


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not logged in or session expired.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def _user_from_token(token: str, session: Session) -> User:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[_ALGORITHM])
        if payload.get("typ") == "ticket":  # a video/socket ticket is not a login
            raise _unauthorized()
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise _unauthorized() from None

    user = session.get(User, user_id)
    # Checked against the database every time, so a disabled or demoted user
    # loses access immediately, even with a token that hasn't expired.
    if user is None or not user.is_active:
        raise _unauthorized()
    return user


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: Session = Depends(get_session),
) -> User:
    """Any logged-in, active user (admin or officer)."""
    if credentials is None:
        raise _unauthorized()
    return _user_from_token(credentials.credentials, session)


def require_video_access(
    camera_id: str,
    ticket: str | None = Query(None),
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: Session = Depends(get_session),
) -> None:
    """Camera video/snapshot: needs a login token or a ticket made for this camera."""
    if ticket is not None:
        if verify_ticket(ticket, f"camera:{camera_id}"):
            return
        raise _unauthorized()
    if credentials is None:
        raise _unauthorized()
    _user_from_token(credentials.credentials, session)


def require_admin(user: User = Depends(get_current_user)) -> User:
    """Admin-only routes. Officers get 403."""
    if user.role != ROLE_ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required.")
    return user
