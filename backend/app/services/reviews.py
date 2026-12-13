from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import BadRequestError, NotFoundError
from app.models.booking import Booking
from app.models.listing import Listing
from app.models.review import Review
from app.models.user import User
from app.schemas.review import ReviewBreakdownOut, ReviewCreateIn, ReviewOut, ReviewsResponseOut


def recalculate_listing_rating(db: Session, listing: Listing) -> None:
    reviews = list(db.scalars(select(Review).where(Review.listing_id == listing.id)).all())
    if not reviews:
        listing.rating_avg = 0.0
        listing.review_count = 0
        return

    avg_rating = sum(r.rating for r in reviews) / len(reviews)
    listing.rating_avg = round(avg_rating, 2)
    listing.review_count = len(reviews)


def get_listing_reviews(db: Session, listing_id: int) -> ReviewsResponseOut:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise NotFoundError("Listing not found.")

    reviews = list(
        db.scalars(
            select(Review)
            .options(joinedload(Review.author))
            .where(Review.listing_id == listing_id)
            .order_by(Review.created_at.desc())
        )
        .unique()
        .all()
    )

    if reviews:
        count = len(reviews)
        breakdown = ReviewBreakdownOut(
            cleanliness=round(sum(r.cleanliness for r in reviews) / count, 2),
            accuracy=round(sum(r.accuracy for r in reviews) / count, 2),
            communication=round(sum(r.communication for r in reviews) / count, 2),
            location=round(sum(r.location for r in reviews) / count, 2),
            checkin=round(sum(r.checkin for r in reviews) / count, 2),
            value=round(sum(r.value for r in reviews) / count, 2),
        )
    else:
        breakdown = ReviewBreakdownOut(
            cleanliness=0.0,
            accuracy=0.0,
            communication=0.0,
            location=0.0,
            checkin=0.0,
            value=0.0,
        )

    return ReviewsResponseOut(
        rating_avg=listing.rating_avg,
        review_count=listing.review_count,
        breakdown=breakdown,
        items=[ReviewOut.model_validate(r) for r in reviews],
    )


def create_listing_review(
    db: Session,
    listing_id: int,
    author: User,
    data: ReviewCreateIn,
) -> ReviewOut:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise NotFoundError("Listing not found.")
    if listing.host_id == author.id:
        raise BadRequestError("Hosts cannot leave reviews on their own listing.")

    existing = db.scalars(
        select(Review).where(Review.listing_id == listing_id, Review.author_id == author.id)
    ).first()
    if existing:
        raise BadRequestError("You have already reviewed this listing.")

    matching_booking = db.scalars(
        select(Booking).where(
            Booking.listing_id == listing_id,
            Booking.guest_id == author.id,
            Booking.status.in_(["completed", "confirmed"]),
        )
    ).first()

    review = Review(
        listing_id=listing_id,
        author_id=author.id,
        booking_id=matching_booking.id if matching_booking else None,
        rating=data.rating,
        cleanliness=data.cleanliness,
        accuracy=data.accuracy,
        communication=data.communication,
        location=data.location,
        checkin=data.checkin,
        value=data.value,
        comment=data.comment.strip(),
    )
    db.add(review)
    db.flush()
    recalculate_listing_rating(db, listing)
    db.commit()

    created = (
        db.scalars(
            select(Review).options(joinedload(Review.author)).where(Review.id == review.id)
        )
        .unique()
        .one()
    )
    return ReviewOut.model_validate(created)
