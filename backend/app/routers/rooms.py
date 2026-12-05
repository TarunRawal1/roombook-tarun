from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from fastapi import HTTPException
from sqlalchemy import select
from datetime import datetime, date, time, timedelta

from ..db import get_db
from ..models import Room,User,Booking
from ..scheduling import generate_candidates,is_room_available,are_attendees_available
from ..schemas import RoomIn, RoomOut, SlotSuggestOut,SuggestedSlot,BookingReq

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.get("", response_model=list[RoomOut])
def list_rooms(db: Session = Depends(get_db)):
    return db.scalars(select(Room).order_by(Room.id)).all()


@router.get("/{room_id}", response_model=RoomOut)
def get_room(room_id: int, db: Session = Depends(get_db)):
    room = db.get(Room, room_id)
    if room is None:
        raise HTTPException(status_code=404, detail="Room not found")
    return room


@router.post("", response_model=RoomOut, status_code=201)
def create_room(payload: RoomIn, db: Session = Depends(get_db)):
    room = Room(name=payload.name, capacity=payload.capacity)
    db.add(room)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A room with that name already exists")
    return room


@router.post("/{room_id}/suggest", response_model=SlotSuggestOut)
def suggest_room(
    room_id: int,
    payload: BookingReq,
    db: Session = Depends(get_db)
):
    # 1. Check whether room exists
    room = db.get(Room, room_id)

    if room is None:
        raise HTTPException(
            status_code=404,
            detail="Room not found"
        )

    # 2. Fetch selected attendees
    attendee_ids = set(payload.attendee_ids)

    attendees = db.scalars(
        select(User).where(User.id.in_(attendee_ids))
    ).all()
    day_start = datetime.combine(payload.date, time.min)
    next_day_start = day_start + timedelta(days=1)
    
    attendee_bookings = db.scalars(
    select(Booking).where(
        Booking.start < next_day_start,
        Booking.end > day_start,
        Booking.attendees.any(User.id.in_(attendee_ids))
    )).all()

    # 3. Check whether all attendees exist
    if len(attendees) != len(attendee_ids):
        raise HTTPException(
            status_code=400,
            detail="Unknown attendee"
        )

    # 4. Check room capacity
    if len(attendee_ids) > room.capacity:
        raise HTTPException(
            status_code=400,
            detail="Room capacity exceeded"
        )

    # 5. Check intern restriction
    if room.name == "Board Room" and any(
        user.role == "intern" for user in attendees
    ):
        raise HTTPException(
            status_code=400,
            detail="Interns cannot book the Board Room"
        )

    # Scheduling logic will come next
   

    room_bookings = db.scalars(
        select(Booking).where(
            Booking.room_id == room_id,
            Booking.start < next_day_start,
            Booking.end > day_start
        )
    ).all()
    

    candidates = generate_candidates(
    payload.date,
    payload.duration_minutes
    )

    available_slots = []

    for start, end in candidates:
      if (
             is_room_available(start, end, room_bookings)
            and are_attendees_available(start, end, attendee_bookings)
        ):
        available_slots.append({
            "start": start,
            "end": end
        })

        if len(available_slots) == 3:
             break

    return {"suggestions": available_slots}
    
