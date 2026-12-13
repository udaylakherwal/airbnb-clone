from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.core.security import get_current_user
from app.models.listing import Listing
from app.models.user import User
from app.models.wishlist import Wishlist
from app.schemas.listing import ListingCardOut
from app.schemas.wishlist import WishlistToggleOut
from app.services.listings import serialize_listing_card

router = APIRouter(prefix="/api/wishlists", tags=["wishlists"])


@router.get("", response_model=List[ListingCardOut])
def list_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ListingCardOut]:
    stmt = (
        select(Listing)
        .join(Wishlist, Wishlist.listing_id == Listing.id)
        .options(joinedload(Listing.host), selectinload(Listing.images))
        .where(Wishlist.user_id == current_user.id, Listing.is_active.is_(True))
        .order_by(Wishlist.created_at.desc())
    )
    listings = list(db.scalars(stmt).unique().all())
    wishlisted_ids = {item.id for item in listings}
    return [serialize_listing_card(item, wishlisted_ids) for item in listings]


@router.post("/{listing_id}/toggle", response_model=WishlistToggleOut)
def toggle_wishlist(
    listing_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WishlistToggleOut:
    listing = db.get(Listing, listing_id)
    if not listing or not listing.is_active:
        raise NotFoundError("Listing not found.")

    existing = db.scalars(
        select(Wishlist).where(
            Wishlist.user_id == current_user.id,
            Wishlist.listing_id == listing_id,
        )
    ).first()

    if existing:
        db.delete(existing)
        db.commit()
        return WishlistToggleOut(listing_id=listing_id, is_wishlisted=False)

    db.add(Wishlist(user_id=current_user.id, listing_id=listing_id))
    db.commit()
    return WishlistToggleOut(listing_id=listing_id, is_wishlisted=True)
