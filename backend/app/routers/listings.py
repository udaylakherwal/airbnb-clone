from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_optional_current_user
from app.models.listing import Amenity
from app.models.user import User
from app.schemas.listing import (
    AmenityOut,
    AvailabilityOut,
    ListingCardOut,
    ListingDetailOut,
    PaginatedListingsOut,
)
from app.services.listings import (
    get_listing_availability,
    get_listing_detail,
    get_similar_listings,
    search_listings,
)

router = APIRouter(prefix="/api/listings", tags=["listings"])


@router.get("/amenities", response_model=List[AmenityOut])
def list_amenities(db: Session = Depends(get_db)) -> List[AmenityOut]:
    items = list(db.scalars(select(Amenity).order_by(Amenity.category.asc(), Amenity.name.asc())).all())
    return [AmenityOut.model_validate(item) for item in items]


@router.get("", response_model=PaginatedListingsOut)
def get_listings(
    location: Optional[str] = Query(default=None),
    check_in: Optional[date] = Query(default=None),
    check_out: Optional[date] = Query(default=None),
    guests: Optional[int] = Query(default=None, ge=1, le=32),
    category: Optional[str] = Query(default=None),
    property_type: Optional[str] = Query(default=None),
    min_price: Optional[int] = Query(default=None, ge=0),
    max_price: Optional[int] = Query(default=None, ge=0),
    bedrooms: Optional[int] = Query(default=None, ge=0),
    beds: Optional[int] = Query(default=None, ge=0),
    bathrooms: Optional[float] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    superhost: Optional[bool] = Query(default=None),
    amenities: Optional[str] = Query(default=None, description="Comma-separated amenity slugs"),
    sort: str = Query(default="recommended"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=48),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> PaginatedListingsOut:
    amenity_list = [s.strip() for s in amenities.split(",") if s.strip()] if amenities else None
    return search_listings(
        db,
        location=location,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
        category=category,
        property_type=property_type,
        min_price=min_price,
        max_price=max_price,
        bedrooms=bedrooms,
        beds=beds,
        bathrooms=bathrooms,
        min_rating=min_rating,
        superhost=superhost,
        amenities=amenity_list,
        sort=sort,
        page=page,
        limit=limit,
        user=current_user,
    )


@router.get("/{listing_id}", response_model=ListingDetailOut)
def get_listing(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> ListingDetailOut:
    return get_listing_detail(db, listing_id, current_user)


@router.get("/{listing_id}/availability", response_model=AvailabilityOut)
def get_availability(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> AvailabilityOut:
    return get_listing_availability(db, listing_id, current_user)


@router.get("/{listing_id}/similar", response_model=List[ListingCardOut])
def get_similar(
    listing_id: int,
    limit: int = Query(default=4, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> List[ListingCardOut]:
    return get_similar_listings(db, listing_id, limit=limit, user=current_user)
