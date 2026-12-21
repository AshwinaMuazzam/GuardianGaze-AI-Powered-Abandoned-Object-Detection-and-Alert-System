from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import TICKET_SECONDS, create_access_token, create_ticket, get_current_user, is_valid_scope
from app.db.database import get_session
from app.db.models import User
from app.db.security import verify_password
from app.routes.users import UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginIn(BaseModel):
    email: str
    password: str


class LoginOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


@router.post("/login", response_model=LoginOut)
def login(body: LoginIn, session: Session = Depends(get_session)) -> LoginOut:
    user = session.scalar(select(User).where(User.email == body.email.strip().lower()))
    # Same message for "no such user" and "wrong password" on purpose.
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account has been disabled.")

    user.last_login_at = datetime.now(timezone.utc)
    session.commit()
    return LoginOut(access_token=create_access_token(user), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> User:
    return user


class TicketIn(BaseModel):
    scope: str  # "alerts" or "camera:camera01"


class TicketOut(BaseModel):
    ticket: str
    expires_in: int


@router.post("/ticket", response_model=TicketOut)
def ticket(body: TicketIn, user: User = Depends(get_current_user)) -> TicketOut:
    """A short-lived pass for one camera's video (or the alerts socket)."""
    if not is_valid_scope(body.scope):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Unknown ticket scope.")
    return TicketOut(ticket=create_ticket(user, body.scope), expires_in=TICKET_SECONDS)
