import secrets
import string
from datetime import date
from typing import List, Optional

from sqlalchemy import select, text
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.models.booking import Booking
from app.models.listing import Listing
from app.models.user import User
from app.schemas.booking import (
    BookingCreateIn,
    BookingGuestSummary,
    BookingListingSummary,
    BookingOut,
    BookingQuoteIn,
    BookingQuoteOut,
)
from app.services.pricing import calculate_price_breakdown


def _generate_confirmation_code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "HM" + "".join(secrets.choice(alphabet) for _ in range(8))


def _find_overlapping_booking(
    db: Session,
    listing_id: int,
    check_in: date,
    check_out: date,
) -> Optional[Booking]:
    stmt = select(Booking).where(
        Booking.listing_id == listing_id,
        Booking.status.in_(["confirmed", "pending"]),
        Booking.check_in < check_out,
        Booking.check_out > check_in,
    )
    return db.scalars(stmt).first()


def serialize_booking(booking: Booking, include_guest: bool = False) -> BookingOut:
    cover_image = booking.listing.images[0].url if booking.listing and booking.listing.images else None
    host_name = booking.listing.host.name if booking.listing and booking.listing.host else "Host"

    guest_summary = None
    if include_guest and booking.guest:
        guest_summary = BookingGuestSummary(
            id=booking.guest.id,
            name=booking.guest.name,
            email=booking.guest.email,
            avatar_url=booking.guest.avatar_url,
        )

    return BookingOut(
        id=booking.id,
        confirmation_code=booking.confirmation_code,
        listing_id=booking.listing_id,
        guest_id=booking.guest_id,
        check_in=booking.check_in,
        check_out=booking.check_out,
        adults=booking.adults,
        children=booking.children,
        infants=booking.infants,
        guests_total=booking.guests_total,
        nights=booking.nights,
        nightly_rate=booking.nightly_rate,
        subtotal=booking.subtotal,
        cleaning_fee=booking.cleaning_fee,
        service_fee=booking.service_fee,
        taxes=booking.taxes,
        total_price=booking.total_price,
        status=booking.status,
        payment_method_last4=booking.payment_method_last4,
        special_requests=booking.special_requests,
        created_at=booking.created_at,
        listing=BookingListingSummary(
            id=booking.listing.id,
            title=booking.listing.title,
            city=booking.listing.city,
            country=booking.listing.country,
            property_type=booking.listing.property_type,
            cover_image=cover_image,
            host_name=host_name,
        ),
        guest=guest_summary,
    )


def _validate_booking_request(
    db: Session,
    payload: BookingQuoteIn,
    user: Optional[User] = None,
) -> tuple[Listing, Optional[str]]:
    listing = db.get(Listing, payload.listing_id)
    if not listing or not listing.is_active:
        raise NotFoundError("Listing is unavailable or not found.")

    today = date.today()
    if payload.check_in < today:
        return listing, "Check-in date cannot be in the past."

    nights = (payload.check_out - payload.check_in).days
    if nights < 1:
        return listing, "Stay must be at least 1 night."
    if nights > 90:
        return listing, "Stays longer than 90 nights are not supported."

    guests_total = payload.adults + payload.children
    if guests_total > listing.max_guests:
        return listing, f"Maximum guest capacity for this place is {listing.max_guests}."

    if user and listing.host_id == user.id:
        return listing, "Hosts cannot reserve their own listing."

    overlap = _find_overlapping_booking(db, listing.id, payload.check_in, payload.check_out)
    if overlap:
        return listing, "Selected dates overlap with an existing reservation."

    return listing, None


def get_booking_quote(
    db: Session,
    payload: BookingQuoteIn,
    user: Optional[User] = None,
) -> BookingQuoteOut:
    listing, conflict_reason = _validate_booking_request(db, payload, user)
    nights = (payload.check_out - payload.check_in).days
    breakdown = calculate_price_breakdown(
        nightly_rate=listing.price_per_night,
        cleaning_fee=listing.cleaning_fee,
        nights=nights,
    )
    return BookingQuoteOut(
        listing_id=listing.id,
        check_in=payload.check_in,
        check_out=payload.check_out,
        nights=breakdown.nights,
        nightly_rate=breakdown.nightly_rate,
        subtotal=breakdown.subtotal,
        cleaning_fee=breakdown.cleaning_fee,
        service_fee=breakdown.service_fee,
        taxes=breakdown.taxes,
        total_price=breakdown.total_price,
        is_available=conflict_reason is None,
        conflict_reason=conflict_reason,
    )


def create_booking(db: Session, guest: User, payload: BookingCreateIn) -> BookingOut:
    # Acquire an immediate SQLite write lock to serialize concurrent reservation attempts
    if db.get_bind().dialect.name == "sqlite":
        if db.in_transaction():
            db.commit()
        db.execute(text("BEGIN IMMEDIATE"))

    try:
        listing, conflict_reason = _validate_booking_request(db, payload, guest)
        if conflict_reason:
            if "overlap" in conflict_reason.lower():
                raise ConflictError(conflict_reason, code="DATES_UNAVAILABLE")
            raise BadRequestError(conflict_reason, code="INVALID_BOOKING")

        nights = (payload.check_out - payload.check_in).days
        breakdown = calculate_price_breakdown(
            nightly_rate=listing.price_per_night,
            cleaning_fee=listing.cleaning_fee,
            nights=nights,
        )

        booking = Booking(
            confirmation_code=_generate_confirmation_code(),
            listing_id=listing.id,
            guest_id=guest.id,
            check_in=payload.check_in,
            check_out=payload.check_out,
            adults=payload.adults,
            children=payload.children,
            infants=payload.infants,
            guests_total=payload.adults + payload.children,
            nights=breakdown.nights,
            nightly_rate=breakdown.nightly_rate,
            subtotal=breakdown.subtotal,
            cleaning_fee=breakdown.cleaning_fee,
            service_fee=breakdown.service_fee,
            taxes=breakdown.taxes,
            total_price=breakdown.total_price,
            status="confirmed",
            payment_method_last4=payload.payment_method_last4,
            special_requests=payload.special_requests.strip() if payload.special_requests else None,
        )
        db.add(booking)
        db.commit()
    except Exception:
        db.rollback()
        raise

    created = (
        db.scalars(
            select(Booking)
            .options(
                joinedload(Booking.listing).selectinload(Listing.images),
                joinedload(Booking.listing).joinedload(Listing.host),
            )
            .where(Booking.id == booking.id)
        )
        .unique()
        .one()
    )
    return serialize_booking(created)


def get_guest_bookings(db: Session, guest: User) -> List[BookingOut]:
    stmt = (
        select(Booking)
        .options(
            joinedload(Booking.listing).selectinload(Listing.images),
            joinedload(Booking.listing).joinedload(Listing.host),
        )
        .where(Booking.guest_id == guest.id)
        .order_by(Booking.check_in.desc(), Booking.created_at.desc())
    )
    bookings = list(db.scalars(stmt).unique().all())
    return [serialize_booking(b) for b in bookings]


def cancel_guest_booking(db: Session, booking_id: int, guest: User) -> BookingOut:
    booking = (
        db.scalars(
            select(Booking)
            .options(
                joinedload(Booking.listing).selectinload(Listing.images),
                joinedload(Booking.listing).joinedload(Listing.host),
            )
            .where(Booking.id == booking_id)
        )
        .unique()
        .first()
    )
    if not booking:
        raise NotFoundError("Booking not found.")
    if booking.guest_id != guest.id:
        raise ForbiddenError("You can only cancel your own trips.")
    if booking.status == "cancelled":
        raise BadRequestError("This booking is already cancelled.")
    if booking.status == "completed":
        raise BadRequestError("Completed stays cannot be cancelled.")

    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)
    return serialize_booking(booking)
