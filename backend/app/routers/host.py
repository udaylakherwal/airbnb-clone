from typing import List

from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.database import get_db
from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.core.security import get_current_user
from app.models.booking import Booking
from app.models.listing import Listing
from app.models.user import User
from app.schemas.booking import BookingOut, BookingStatusUpdateIn
from app.schemas.listing import ListingCardOut, ListingCreateIn, ListingDetailOut, ListingUpdateIn
from app.services.bookings import serialize_booking
from app.services.listings import (
    create_listing,
    delete_listing,
    get_wishlisted_listing_ids,
    serialize_listing_card,
    update_listing,
)

router = APIRouter(prefix="/api/host", tags=["host"])


class HostDashboardStatsOut(BaseModel):
    total_listings: int
    active_listings: int
    total_bookings: int
    upcoming_bookings: int
    total_revenue: float
    avg_rating: float


@router.get("/dashboard", response_model=HostDashboardStatsOut)
def host_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HostDashboardStatsOut:
    listings = list(db.scalars(select(Listing).where(Listing.host_id == current_user.id)).all())
    listing_ids = [item.id for item in listings]

    bookings: List[Booking] = []
    if listing_ids:
        bookings = list(
            db.scalars(select(Booking).where(Booking.listing_id.in_(listing_ids))).all()
        )

    active_bookings = [b for b in bookings if b.status in ("confirmed", "completed")]
    upcoming_bookings = [b for b in bookings if b.status == "confirmed"]
    total_revenue = round(sum(b.subtotal + b.cleaning_fee for b in active_bookings), 2)

    rated = [l.rating_avg for l in listings if l.review_count > 0]
    avg_rating = round(sum(rated) / len(rated), 2) if rated else 0.0

    return HostDashboardStatsOut(
        total_listings=len(listings),
        active_listings=sum(1 for l in listings if l.is_active),
        total_bookings=len(bookings),
        upcoming_bookings=len(upcoming_bookings),
        total_revenue=total_revenue,
        avg_rating=avg_rating,
    )


@router.get("/listings", response_model=List[ListingCardOut])
def host_listings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ListingCardOut]:
    stmt = (
        select(Listing)
        .options(joinedload(Listing.host), selectinload(Listing.images))
        .where(Listing.host_id == current_user.id)
        .order_by(Listing.created_at.desc())
    )
    listings = list(db.scalars(stmt).unique().all())
    wishlisted_ids = get_wishlisted_listing_ids(db, current_user)
    return [serialize_listing_card(item, wishlisted_ids) for item in listings]


@router.post("/listings", response_model=ListingDetailOut, status_code=status.HTTP_201_CREATED)
def create_host_listing(
    payload: ListingCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return create_listing(db, current_user, payload)


@router.patch("/listings/{listing_id}", response_model=ListingDetailOut)
def update_host_listing(
    listing_id: int,
    payload: ListingUpdateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return update_listing(db, listing_id, current_user, payload)


@router.delete("/listings/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_host_listing(
    listing_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    delete_listing(db, listing_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/bookings", response_model=List[BookingOut])
def host_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[BookingOut]:
    stmt = (
        select(Booking)
        .join(Listing, Booking.listing_id == Listing.id)
        .options(
            joinedload(Booking.listing).selectinload(Listing.images),
            joinedload(Booking.listing).joinedload(Listing.host),
            joinedload(Booking.guest),
        )
        .where(Listing.host_id == current_user.id)
        .order_by(Booking.check_in.desc(), Booking.created_at.desc())
    )
    bookings = list(db.scalars(stmt).unique().all())
    return [serialize_booking(b, include_guest=True) for b in bookings]


@router.patch("/bookings/{booking_id}/status", response_model=BookingOut)
def update_host_booking_status(
    booking_id: int,
    payload: BookingStatusUpdateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    booking = (
        db.scalars(
            select(Booking)
            .options(
                joinedload(Booking.listing).selectinload(Listing.images),
                joinedload(Booking.listing).joinedload(Listing.host),
                joinedload(Booking.guest),
            )
            .where(Booking.id == booking_id)
        )
        .unique()
        .first()
    )
    if not booking:
        raise NotFoundError("Booking not found.")
    if booking.listing.host_id != current_user.id:
        raise ForbiddenError("You can only manage reservations for your own listings.")
    if booking.status in ("cancelled", "completed"):
        raise BadRequestError(
            f"Cannot change status of a reservation that is already {booking.status}."
        )

    booking.status = payload.status
    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, include_guest=True)
