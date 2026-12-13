from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.user import HostSummaryOut
from app.schemas.validators import validate_safe_url


class AmenityOut(BaseModel):
    id: int
    slug: str
    name: str
    icon: str
    category: str

    model_config = ConfigDict(from_attributes=True)


class ListingImageOut(BaseModel):
    id: int
    url: str
    caption: Optional[str] = None
    display_order: int

    model_config = ConfigDict(from_attributes=True)


class ListingImageIn(BaseModel):
    url: str = Field(min_length=1, max_length=1000)
    caption: Optional[str] = Field(default=None, max_length=255)

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        validated = validate_safe_url(v)
        if not validated:
            raise ValueError("Image URL is required.")
        return validated


class ListingCardOut(BaseModel):
    id: int
    host_id: int
    title: str
    property_type: str
    category: str
    city: str
    state: Optional[str] = None
    country: str
    latitude: float
    longitude: float
    price_per_night: int
    cleaning_fee: int
    max_guests: int
    bedrooms: int
    beds: int
    bathrooms: float
    rating_avg: float
    review_count: int
    is_active: bool
    is_superhost: bool = False
    is_wishlisted: bool = False
    images: List[ListingImageOut] = []

    model_config = ConfigDict(from_attributes=True)


class ListingDetailOut(ListingCardOut):
    description: str
    address: str
    house_rules: Optional[str] = None
    check_in_time: str
    check_out_time: str
    created_at: datetime
    host: HostSummaryOut
    amenities: List[AmenityOut] = []


class ListingCreateIn(BaseModel):
    title: str = Field(min_length=5, max_length=160)
    description: str = Field(min_length=20, max_length=4000)
    property_type: str = Field(min_length=2, max_length=64)
    category: str = Field(min_length=2, max_length=64)
    address: str = Field(min_length=3, max_length=255)
    city: str = Field(min_length=2, max_length=120)
    state: Optional[str] = Field(default=None, max_length=120)
    country: str = Field(min_length=2, max_length=120)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    price_per_night: int = Field(ge=10, le=25000)
    cleaning_fee: int = Field(default=35, ge=0, le=5000)
    max_guests: int = Field(ge=1, le=32)
    bedrooms: int = Field(ge=0, le=20)
    beds: int = Field(ge=1, le=32)
    bathrooms: float = Field(ge=0.5, le=20)
    house_rules: Optional[str] = Field(default=None, max_length=1500)
    check_in_time: str = Field(default="15:00", max_length=20)
    check_out_time: str = Field(default="11:00", max_length=20)
    amenity_slugs: List[str] = Field(default_factory=list)
    images: List[ListingImageIn] = Field(min_length=1, max_length=12)


class ListingUpdateIn(BaseModel):
    title: Optional[str] = Field(default=None, min_length=5, max_length=160)
    description: Optional[str] = Field(default=None, min_length=20, max_length=4000)
    property_type: Optional[str] = Field(default=None, min_length=2, max_length=64)
    category: Optional[str] = Field(default=None, min_length=2, max_length=64)
    address: Optional[str] = Field(default=None, min_length=3, max_length=255)
    city: Optional[str] = Field(default=None, min_length=2, max_length=120)
    state: Optional[str] = Field(default=None, max_length=120)
    country: Optional[str] = Field(default=None, min_length=2, max_length=120)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    price_per_night: Optional[int] = Field(default=None, ge=10, le=25000)
    cleaning_fee: Optional[int] = Field(default=None, ge=0, le=5000)
    max_guests: Optional[int] = Field(default=None, ge=1, le=32)
    bedrooms: Optional[int] = Field(default=None, ge=0, le=20)
    beds: Optional[int] = Field(default=None, ge=1, le=32)
    bathrooms: Optional[float] = Field(default=None, ge=0.5, le=20)
    house_rules: Optional[str] = Field(default=None, max_length=1500)
    check_in_time: Optional[str] = Field(default=None, max_length=20)
    check_out_time: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = None
    amenity_slugs: Optional[List[str]] = None
    images: Optional[List[ListingImageIn]] = Field(default=None, min_length=1, max_length=12)


class PaginatedListingsOut(BaseModel):
    items: List[ListingCardOut]
    total: int
    page: int
    limit: int
    total_pages: int


class BlockedRangeOut(BaseModel):
    check_in: date
    check_out: date
    status: str


class AvailabilityOut(BaseModel):
    listing_id: int
    blocked_ranges: List[BlockedRangeOut]
    blocked_dates: List[date]
