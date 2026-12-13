from typing import List, Optional

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, get_optional_current_user
from app.models.user import User
from app.schemas.booking import BookingCreateIn, BookingOut, BookingQuoteIn, BookingQuoteOut
from app.services.bookings import (
    cancel_guest_booking,
    create_booking,
    get_booking_quote,
    get_guest_bookings,
)

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.post("/quote", response_model=BookingQuoteOut)
def quote_booking(
    payload: BookingQuoteIn,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> BookingQuoteOut:
    return get_booking_quote(db, payload, current_user)


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_stay(
    payload: BookingCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return create_booking(db, current_user, payload)


@router.get("/my-trips", response_model=List[BookingOut])
def my_trips(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[BookingOut]:
    return get_guest_bookings(db, current_user)


@router.patch("/{booking_id}/cancel", response_model=BookingOut)
def cancel_trip(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return cancel_guest_booking(db, booking_id, current_user)
