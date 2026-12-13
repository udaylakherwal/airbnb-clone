from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class ReviewAuthorOut(BaseModel):
    id: int
    name: str
    avatar_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ReviewCreateIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    cleanliness: int = Field(default=5, ge=1, le=5)
    accuracy: int = Field(default=5, ge=1, le=5)
    communication: int = Field(default=5, ge=1, le=5)
    location: int = Field(default=5, ge=1, le=5)
    checkin: int = Field(default=5, ge=1, le=5)
    value: int = Field(default=5, ge=1, le=5)
    comment: str = Field(min_length=10, max_length=2000)


class ReviewOut(BaseModel):
    id: int
    listing_id: int
    author_id: int
    rating: int
    cleanliness: int
    accuracy: int
    communication: int
    location: int
    checkin: int
    value: int
    comment: str
    created_at: datetime
    author: ReviewAuthorOut

    model_config = ConfigDict(from_attributes=True)


class ReviewBreakdownOut(BaseModel):
    cleanliness: float
    accuracy: float
    communication: float
    location: float
    checkin: float
    value: float


class ReviewsResponseOut(BaseModel):
    rating_avg: float
    review_count: int
    breakdown: ReviewBreakdownOut
    items: List[ReviewOut]
