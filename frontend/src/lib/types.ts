export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url?: string | null;
  bio?: string | null;
  is_host: boolean;
  is_superhost: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface HostSummary {
  id: number;
  name: string;
  avatar_url?: string | null;
  bio?: string | null;
  is_superhost: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface Amenity {
  id: number;
  slug: string;
  name: string;
  icon: string;
  category: string;
}

export interface ListingImage {
  id: number;
  url: string;
  caption?: string | null;
  display_order: number;
}

export interface ListingCard {
  id: number;
  host_id: number;
  title: string;
  property_type: string;
  category: string;
  city: string;
  state?: string | null;
  country: string;
  latitude: number;
  longitude: number;
  price_per_night: number;
  cleaning_fee: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  rating_avg: number;
  review_count: number;
  is_active: boolean;
  is_superhost: boolean;
  is_wishlisted: boolean;
  images: ListingImage[];
}

export interface ListingDetail extends ListingCard {
  description: string;
  address: string;
  house_rules?: string | null;
  check_in_time: string;
  check_out_time: string;
  created_at: string;
  host: HostSummary;
  amenities: Amenity[];
}

export interface PaginatedListings {
  items: ListingCard[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface AvailabilityResponse {
  listing_id: number;
  blocked_ranges: Array<{
    check_in: string;
    check_out: string;
    status: string;
  }>;
  blocked_dates: string[];
}

export interface BookingQuote {
  listing_id: number;
  check_in: string;
  check_out: string;
  nights: number;
  nightly_rate: number;
  subtotal: number;
  cleaning_fee: number;
  service_fee: number;
  taxes: number;
  total_price: number;
  is_available: boolean;
  conflict_reason?: string | null;
}

export interface Booking {
  id: number;
  confirmation_code: string;
  listing_id: number;
  guest_id: number;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  infants: number;
  guests_total: number;
  nights: number;
  nightly_rate: number;
  subtotal: number;
  cleaning_fee: number;
  service_fee: number;
  taxes: number;
  total_price: number;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  payment_method_last4: string;
  special_requests?: string | null;
  created_at: string;
  listing: {
    id: number;
    title: string;
    city: string;
    country: string;
    property_type: string;
    cover_image?: string | null;
    host_name: string;
  };
  guest?: {
    id: number;
    name: string;
    email: string;
    avatar_url?: string | null;
  } | null;
}

export interface Review {
  id: number;
  listing_id: number;
  author_id: number;
  rating: number;
  cleanliness: number;
  accuracy: number;
  communication: number;
  location: number;
  checkin: number;
  value: number;
  comment: string;
  created_at: string;
  author: {
    id: number;
    name: string;
    avatar_url?: string | null;
  };
}

export interface ReviewsResponse {
  rating_avg: number;
  review_count: number;
  breakdown: {
    cleanliness: number;
    accuracy: number;
    communication: number;
    location: number;
    checkin: number;
    value: number;
  };
  items: Review[];
}

export interface HostDashboardStats {
  total_listings: number;
  active_listings: number;
  total_bookings: number;
  upcoming_bookings: number;
  total_revenue: number;
  avg_rating: number;
}

export interface SearchFilters {
  location?: string;
  check_in?: string;
  check_out?: string;
  guests?: number;
  category?: string;
  property_type?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  beds?: number;
  bathrooms?: number;
  min_rating?: number;
  superhost?: boolean;
  amenities?: string[];
  sort?: string;
  page?: number;
  limit?: number;
}
