import math
from datetime import date, timedelta
from typing import List, Optional, Set

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.models.booking import Booking
from app.models.listing import Amenity, Listing, ListingImage
from app.models.user import User
from app.models.wishlist import Wishlist
from app.schemas.listing import (
    AvailabilityOut,
    BlockedRangeOut,
    ListingCardOut,
    ListingCreateIn,
    ListingDetailOut,
    ListingUpdateIn,
    PaginatedListingsOut,
)


def get_wishlisted_listing_ids(db: Session, user: Optional[User]) -> Set[int]:
    if not user:
        return set()
    rows = db.scalars(select(Wishlist.listing_id).where(Wishlist.user_id == user.id)).all()
    return set(rows)


def serialize_listing_card(listing: Listing, wishlisted_ids: Set[int]) -> ListingCardOut:
    return ListingCardOut(
        id=listing.id,
        host_id=listing.host_id,
        title=listing.title,
        property_type=listing.property_type,
        category=listing.category,
        city=listing.city,
        state=listing.state,
        country=listing.country,
        latitude=listing.latitude,
        longitude=listing.longitude,
        price_per_night=listing.price_per_night,
        cleaning_fee=listing.cleaning_fee,
        max_guests=listing.max_guests,
        bedrooms=listing.bedrooms,
        beds=listing.beds,
        bathrooms=listing.bathrooms,
        rating_avg=listing.rating_avg,
        review_count=listing.review_count,
        is_active=listing.is_active,
        is_superhost=bool(listing.host.is_superhost) if listing.host else False,
        is_wishlisted=listing.id in wishlisted_ids,
        images=listing.images,
    )


def serialize_listing_detail(listing: Listing, wishlisted_ids: Set[int]) -> ListingDetailOut:
    return ListingDetailOut(
        id=listing.id,
        host_id=listing.host_id,
        title=listing.title,
        description=listing.description,
        property_type=listing.property_type,
        category=listing.category,
        address=listing.address,
        city=listing.city,
        state=listing.state,
        country=listing.country,
        latitude=listing.latitude,
        longitude=listing.longitude,
        price_per_night=listing.price_per_night,
        cleaning_fee=listing.cleaning_fee,
        max_guests=listing.max_guests,
        bedrooms=listing.bedrooms,
        beds=listing.beds,
        bathrooms=listing.bathrooms,
        house_rules=listing.house_rules,
        check_in_time=listing.check_in_time,
        check_out_time=listing.check_out_time,
        rating_avg=listing.rating_avg,
        review_count=listing.review_count,
        is_active=listing.is_active,
        is_superhost=bool(listing.host.is_superhost) if listing.host else False,
        is_wishlisted=listing.id in wishlisted_ids,
        created_at=listing.created_at,
        host=listing.host,
        images=listing.images,
        amenities=listing.amenities,
    )


def search_listings(
    db: Session,
    *,
    location: Optional[str] = None,
    check_in: Optional[date] = None,
    check_out: Optional[date] = None,
    guests: Optional[int] = None,
    category: Optional[str] = None,
    property_type: Optional[str] = None,
    min_price: Optional[int] = None,
    max_price: Optional[int] = None,
    bedrooms: Optional[int] = None,
    beds: Optional[int] = None,
    bathrooms: Optional[float] = None,
    min_rating: Optional[float] = None,
    superhost: Optional[bool] = None,
    amenities: Optional[List[str]] = None,
    sort: str = "recommended",
    page: int = 1,
    limit: int = 12,
    user: Optional[User] = None,
) -> PaginatedListingsOut:
    query = (
        select(Listing)
        .join(User, Listing.host_id == User.id)
        .options(
            joinedload(Listing.host),
            selectinload(Listing.images),
        )
        .where(Listing.is_active.is_(True))
    )

    if location and location.strip():
        term = f"%{location.strip()}%"
        query = query.where(
            or_(
                Listing.city.ilike(term),
                Listing.state.ilike(term),
                Listing.country.ilike(term),
                Listing.address.ilike(term),
                Listing.title.ilike(term),
            )
        )

    if check_in and check_out:
        if check_out <= check_in:
            raise BadRequestError("Check-out date must be after check-in date.")
        overlapping_booking = (
            select(Booking.id)
            .where(
                Booking.listing_id == Listing.id,
                Booking.status.in_(["confirmed", "pending"]),
                Booking.check_in < check_out,
                Booking.check_out > check_in,
            )
            .exists()
        )
        query = query.where(~overlapping_booking)

    if guests is not None and guests > 0:
        query = query.where(Listing.max_guests >= guests)

    if category and category.strip() and category.strip().lower() != "all":
        query = query.where(Listing.category == category.strip())

    if property_type and property_type.strip():
        types = [t.strip() for t in property_type.split(",") if t.strip()]
        if types:
            query = query.where(Listing.property_type.in_(types))

    if min_price is not None:
        query = query.where(Listing.price_per_night >= min_price)

    if max_price is not None:
        query = query.where(Listing.price_per_night <= max_price)

    if bedrooms is not None and bedrooms > 0:
        query = query.where(Listing.bedrooms >= bedrooms)

    if beds is not None and beds > 0:
        query = query.where(Listing.beds >= beds)

    if bathrooms is not None and bathrooms > 0:
        query = query.where(Listing.bathrooms >= bathrooms)

    if min_rating is not None and min_rating > 0:
        query = query.where(Listing.rating_avg >= min_rating)

    if superhost:
        query = query.where(User.is_superhost.is_(True))

    if amenities:
        for slug in amenities:
            cleaned = slug.strip()
            if cleaned:
                query = query.where(Listing.amenities.any(Amenity.slug == cleaned))

    count_query = select(func.count()).select_from(query.with_only_columns(Listing.id).subquery())
    total = int(db.scalar(count_query) or 0)

    if sort == "price_asc":
        query = query.order_by(Listing.price_per_night.asc(), Listing.id.asc())
    elif sort == "price_desc":
        query = query.order_by(Listing.price_per_night.desc(), Listing.id.asc())
    elif sort == "rating_desc":
        query = query.order_by(Listing.rating_avg.desc(), Listing.review_count.desc(), Listing.id.asc())
    elif sort == "newest":
        query = query.order_by(Listing.created_at.desc(), Listing.id.desc())
    else:
        query = query.order_by(
            User.is_superhost.desc(),
            Listing.rating_avg.desc(),
            Listing.review_count.desc(),
            Listing.id.asc(),
        )

    offset = (page - 1) * limit
    listings = list(db.scalars(query.offset(offset).limit(limit)).unique().all())
    wishlisted_ids = get_wishlisted_listing_ids(db, user)
    total_pages = max(1, math.ceil(total / limit)) if total > 0 else 1

    return PaginatedListingsOut(
        items=[serialize_listing_card(item, wishlisted_ids) for item in listings],
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
    )


def get_listing_detail(
    db: Session,
    listing_id: int,
    user: Optional[User] = None,
) -> ListingDetailOut:
    stmt = (
        select(Listing)
        .options(
            joinedload(Listing.host),
            selectinload(Listing.images),
            selectinload(Listing.amenities),
        )
        .where(Listing.id == listing_id)
    )
    listing = db.scalars(stmt).unique().first()
    if not listing or (not listing.is_active and (not user or listing.host_id != user.id)):
        raise NotFoundError("Listing not found.")

    wishlisted_ids = get_wishlisted_listing_ids(db, user)
    return serialize_listing_detail(listing, wishlisted_ids)


def get_similar_listings(
    db: Session,
    listing_id: int,
    limit: int = 4,
    user: Optional[User] = None,
) -> List[ListingCardOut]:
    base = db.get(Listing, listing_id)
    if not base or (not base.is_active and (not user or base.host_id != user.id)):
        raise NotFoundError("Listing not found.")

    stmt = (
        select(Listing)
        .options(joinedload(Listing.host), selectinload(Listing.images))
        .where(and_(Listing.is_active.is_(True), Listing.id != listing_id))
        .order_by(
            (Listing.category == base.category).desc(),
            (Listing.country == base.country).desc(),
            Listing.rating_avg.desc(),
        )
        .limit(limit)
    )
    items = list(db.scalars(stmt).unique().all())
    wishlisted_ids = get_wishlisted_listing_ids(db, user)
    return [serialize_listing_card(item, wishlisted_ids) for item in items]


def get_listing_availability(
    db: Session,
    listing_id: int,
    user: Optional[User] = None,
) -> AvailabilityOut:
    listing = db.get(Listing, listing_id)
    if not listing or (not listing.is_active and (not user or listing.host_id != user.id)):
        raise NotFoundError("Listing not found.")

    today = date.today()
    bookings = db.scalars(
        select(Booking)
        .where(
            Booking.listing_id == listing_id,
            Booking.status.in_(["confirmed", "pending"]),
            Booking.check_out > today,
        )
        .order_by(Booking.check_in.asc())
    ).all()

    blocked_ranges: List[BlockedRangeOut] = []
    blocked_dates_set: Set[date] = set()
    for booking in bookings:
        blocked_ranges.append(
            BlockedRangeOut(
                check_in=booking.check_in,
                check_out=booking.check_out,
                status=booking.status,
            )
        )
        cursor = max(booking.check_in, today)
        while cursor < booking.check_out:
            blocked_dates_set.add(cursor)
            cursor += timedelta(days=1)

    return AvailabilityOut(
        listing_id=listing_id,
        blocked_ranges=blocked_ranges,
        blocked_dates=sorted(blocked_dates_set),
    )


def create_listing(db: Session, host: User, data: ListingCreateIn) -> ListingDetailOut:
    if not host.is_host:
        host.is_host = True

    listing = Listing(
        host_id=host.id,
        title=data.title.strip(),
        description=data.description.strip(),
        property_type=data.property_type.strip(),
        category=data.category.strip(),
        address=data.address.strip(),
        city=data.city.strip(),
        state=data.state.strip() if data.state else None,
        country=data.country.strip(),
        latitude=data.latitude,
        longitude=data.longitude,
        price_per_night=data.price_per_night,
        cleaning_fee=data.cleaning_fee,
        max_guests=data.max_guests,
        bedrooms=data.bedrooms,
        beds=data.beds,
        bathrooms=data.bathrooms,
        house_rules=data.house_rules.strip() if data.house_rules else None,
        check_in_time=data.check_in_time,
        check_out_time=data.check_out_time,
        is_active=True,
    )

    if data.amenity_slugs:
        amenities = list(
            db.scalars(select(Amenity).where(Amenity.slug.in_(data.amenity_slugs))).all()
        )
        listing.amenities = amenities

    for idx, img in enumerate(data.images):
        listing.images.append(
            ListingImage(
                url=img.url.strip(),
                caption=img.caption.strip() if img.caption else None,
                display_order=idx,
            )
        )

    db.add(listing)
    db.commit()
    return get_listing_detail(db, listing.id, host)


def update_listing(
    db: Session,
    listing_id: int,
    host: User,
    data: ListingUpdateIn,
) -> ListingDetailOut:
    listing = (
        db.scalars(
            select(Listing)
            .options(selectinload(Listing.images), selectinload(Listing.amenities))
            .where(Listing.id == listing_id)
        )
        .unique()
        .first()
    )
    if not listing:
        raise NotFoundError("Listing not found.")
    if listing.host_id != host.id:
        raise ForbiddenError("You can only edit your own listings.")

    update_fields = data.model_dump(exclude_unset=True, exclude={"amenity_slugs", "images"})
    for field, value in update_fields.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(listing, field, value)

    if data.amenity_slugs is not None:
        amenities = list(
            db.scalars(select(Amenity).where(Amenity.slug.in_(data.amenity_slugs))).all()
        )
        listing.amenities = amenities

    if data.images is not None:
        listing.images.clear()
        db.flush()
        for idx, img in enumerate(data.images):
            listing.images.append(
                ListingImage(
                    url=img.url.strip(),
                    caption=img.caption.strip() if img.caption else None,
                    display_order=idx,
                )
            )

    db.commit()
    return get_listing_detail(db, listing.id, host)


def delete_listing(db: Session, listing_id: int, host: User) -> None:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise NotFoundError("Listing not found.")
    if listing.host_id != host.id:
        raise ForbiddenError("You can only delete your own listings.")
    db.delete(listing)
    db.commit()
