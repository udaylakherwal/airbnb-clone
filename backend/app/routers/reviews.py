from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.review import ReviewCreateIn, ReviewOut, ReviewsResponseOut
from app.services.reviews import create_listing_review, get_listing_reviews

router = APIRouter(prefix="/api/reviews", tags=["reviews"])


@router.get("/listing/{listing_id}", response_model=ReviewsResponseOut)
def list_reviews(listing_id: int, db: Session = Depends(get_db)) -> ReviewsResponseOut:
    return get_listing_reviews(db, listing_id)


@router.post(
    "/listing/{listing_id}",
    response_model=ReviewOut,
    status_code=status.HTTP_201_CREATED,
)
def add_review(
    listing_id: int,
    payload: ReviewCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewOut:
    return create_listing_review(db, listing_id, current_user, payload)
