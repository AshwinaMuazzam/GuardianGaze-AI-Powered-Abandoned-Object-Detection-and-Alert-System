"""Airport areas (e.g. "Terminal 1 - Gate A"). Admins manage them; everyone logged in can read."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import camera_settings
from app.auth import get_current_user, require_admin
from app.db.database import get_session
from app.db.models import Camera, Location

router = APIRouter(prefix="/locations", tags=["locations"])


class LocationOut(BaseModel):
    id: int
    name: str
    description: str | None
    camera_count: int


class LocationIn(BaseModel):
    name: str
    description: str | None = None

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Enter a name for the location.")
        if len(v) > 120:
            raise ValueError("Name is too long (120 characters max).")
        return v

    @field_validator("description")
    @classmethod
    def _description(cls, v: str | None) -> str | None:
        v = (v or "").strip()
        return v or None


def _out(session: Session, loc: Location) -> LocationOut:
    count = session.scalar(select(func.count()).select_from(Camera).where(Camera.location_id == loc.id)) or 0
    return LocationOut(id=loc.id, name=loc.name, description=loc.description, camera_count=count)


def _get(session: Session, location_id: int) -> Location:
    loc = session.get(Location, location_id)
    if loc is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Location not found.")
    return loc


def _check_unique(session: Session, name: str, except_id: int | None = None) -> None:
    query = select(Location).where(func.lower(Location.name) == name.lower())
    existing = session.scalar(query)
    if existing is not None and existing.id != except_id:
        raise HTTPException(status.HTTP_409_CONFLICT, "A location with this name already exists.")


@router.get("", response_model=list[LocationOut], dependencies=[Depends(get_current_user)])
def list_locations(session: Session = Depends(get_session)) -> list[LocationOut]:
    return [_out(session, loc) for loc in session.scalars(select(Location).order_by(Location.name))]


@router.post("", response_model=LocationOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_location(body: LocationIn, session: Session = Depends(get_session)) -> LocationOut:
    _check_unique(session, body.name)
    loc = Location(name=body.name, description=body.description)
    session.add(loc)
    session.commit()
    return _out(session, loc)


@router.patch("/{location_id}", response_model=LocationOut, dependencies=[Depends(require_admin)])
def update_location(location_id: int, body: LocationIn, session: Session = Depends(get_session)) -> LocationOut:
    loc = _get(session, location_id)
    _check_unique(session, body.name, except_id=loc.id)
    loc.name = body.name
    loc.description = body.description
    session.commit()
    camera_settings.apply_all()  # cameras show the new name straight away
    return _out(session, loc)


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def delete_location(location_id: int, session: Session = Depends(get_session)) -> None:
    """Cameras in this location become 'no location'. Past alerts keep the name they had."""
    loc = _get(session, location_id)
    session.delete(loc)
    session.commit()
    camera_settings.apply_all()
