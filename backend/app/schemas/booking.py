from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class BookingQuoteIn(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    adults: int = Field(default=1, ge=1, le=32)
    children: int = Field(default=0, ge=0, le=32)
    infants: int = Field(default=0, ge=0, le=10)

    @model_validator(mode="after")
    def validate_dates(self) -> "BookingQuoteIn":
        if self.check_out <= self.check_in:
            raise ValueError("Check-out date must be after check-in date.")
        return self


class BookingQuoteOut(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    nights: int
    nightly_rate: float
    subtotal: float
    cleaning_fee: float
    service_fee: float
    taxes: float
    total_price: float
    is_available: bool
    conflict_reason: Optional[str] = None


class BookingCreateIn(BookingQuoteIn):
    payment_method_last4: str = Field(default="4242", pattern=r"^\d{4}$")
    special_requests: Optional[str] = Field(default=None, max_length=1000)


class BookingListingSummary(BaseModel):
    id: int
    title: str
    city: str
    country: str
    property_type: str
    cover_image: Optional[str] = None
    host_name: str


class BookingGuestSummary(BaseModel):
    id: int
    name: str
    email: str
    avatar_url: Optional[str] = None


class BookingOut(BaseModel):
    id: int
    confirmation_code: str
    listing_id: int
    guest_id: int
    check_in: date
    check_out: date
    adults: int
    children: int
    infants: int
    guests_total: int
    nights: int
    nightly_rate: float
    subtotal: float
    cleaning_fee: float
    service_fee: float
    taxes: float
    total_price: float
    status: str
    payment_method_last4: str
    special_requests: Optional[str] = None
    created_at: datetime
    listing: BookingListingSummary
    guest: Optional[BookingGuestSummary] = None

    model_config = ConfigDict(from_attributes=True)


class BookingStatusUpdateIn(BaseModel):
    status: Literal["confirmed", "cancelled", "completed"]
