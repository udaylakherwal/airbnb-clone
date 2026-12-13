import type {
  Amenity,
  AvailabilityResponse,
  Booking,
  BookingQuote,
  HostDashboardStats,
  ListingCard,
  ListingDetail,
  PaginatedListings,
  Review,
  ReviewsResponse,
  SearchFilters,
  User,
} from "./types";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {});
  if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!res.ok) {
    const errObj = (data && typeof data === "object" ? data : {}) as {
      detail?: string | Array<{ msg?: string }>;
      code?: string;
    };
    let message = `Request failed (${res.status})`;
    if (typeof errObj.detail === "string") {
      message = errObj.detail;
    } else if (Array.isArray(errObj.detail) && errObj.detail[0]?.msg) {
      message = errObj.detail[0].msg;
    }
    throw new ApiError(message, res.status, errObj.code);
  }

  return data as T;
}

export const api = {
  auth: {
    me: () => request<User>("/api/auth/me"),
    session: () =>
      request<{ authenticated: boolean; user: User | null }>("/api/auth/session"),
    login: (email: string, password: string) =>
      request<{ user: User; access_token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    register: (payload: { name: string; email: string; password: string; is_host?: boolean }) =>
      request<{ user: User; access_token: string }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    demoLogin: (role: "guest" | "host") =>
      request<{ user: User; access_token: string }>("/api/auth/demo-login", {
        method: "POST",
        body: JSON.stringify({ role }),
      }),
    logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),
  },
  users: {
    updateProfile: (payload: { name?: string; bio?: string; avatar_url?: string }) =>
      request<User>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    becomeHost: () => request<User>("/api/users/become-host", { method: "POST" }),
  },
  listings: {
    search: (filters: SearchFilters) => {
      const params = new URLSearchParams();
      if (filters.location) params.set("location", filters.location);
      if (filters.check_in) params.set("check_in", filters.check_in);
      if (filters.check_out) params.set("check_out", filters.check_out);
      if (filters.guests && filters.guests > 0) params.set("guests", String(filters.guests));
      if (filters.category && filters.category !== "All") params.set("category", filters.category);
      if (filters.property_type) params.set("property_type", filters.property_type);
      if (filters.min_price !== undefined) params.set("min_price", String(filters.min_price));
      if (filters.max_price !== undefined) params.set("max_price", String(filters.max_price));
      if (filters.bedrooms && filters.bedrooms > 0) params.set("bedrooms", String(filters.bedrooms));
      if (filters.beds && filters.beds > 0) params.set("beds", String(filters.beds));
      if (filters.bathrooms && filters.bathrooms > 0) params.set("bathrooms", String(filters.bathrooms));
      if (filters.min_rating && filters.min_rating > 0) params.set("min_rating", String(filters.min_rating));
      if (filters.superhost) params.set("superhost", "true");
      if (filters.amenities && filters.amenities.length > 0) {
        params.set("amenities", filters.amenities.join(","));
      }
      if (filters.sort) params.set("sort", filters.sort);
      params.set("page", String(filters.page || 1));
      params.set("limit", String(filters.limit || 12));
      return request<PaginatedListings>(`/api/listings?${params.toString()}`);
    },
    amenities: () => request<Amenity[]>("/api/listings/amenities"),
    detail: (id: number) => request<ListingDetail>(`/api/listings/${id}`),
    availability: (id: number) => request<AvailabilityResponse>(`/api/listings/${id}/availability`),
    similar: (id: number) => request<ListingCard[]>(`/api/listings/${id}/similar?limit=4`),
  },
  bookings: {
    quote: (payload: {
      listing_id: number;
      check_in: string;
      check_out: string;
      adults: number;
      children: number;
      infants: number;
    }) =>
      request<BookingQuote>("/api/bookings/quote", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    create: (payload: {
      listing_id: number;
      check_in: string;
      check_out: string;
      adults: number;
      children: number;
      infants: number;
      payment_method_last4: string;
      special_requests?: string;
    }) =>
      request<Booking>("/api/bookings", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    myTrips: () => request<Booking[]>("/api/bookings/my-trips"),
    cancel: (id: number) =>
      request<Booking>(`/api/bookings/${id}/cancel`, {
        method: "PATCH",
      }),
  },
  reviews: {
    listByListing: (listingId: number) =>
      request<ReviewsResponse>(`/api/reviews/listing/${listingId}`),
    create: (
      listingId: number,
      payload: {
        rating: number;
        cleanliness: number;
        accuracy: number;
        communication: number;
        location: number;
        checkin: number;
        value: number;
        comment: string;
      }
    ) =>
      request<Review>(`/api/reviews/listing/${listingId}`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },
  wishlists: {
    list: () => request<ListingCard[]>("/api/wishlists"),
    toggle: (listingId: number) =>
      request<{ listing_id: number; is_wishlisted: boolean }>(`/api/wishlists/${listingId}/toggle`, {
        method: "POST",
      }),
  },
  host: {
    dashboard: () => request<HostDashboardStats>("/api/host/dashboard"),
    listings: () => request<ListingCard[]>("/api/host/listings"),
    createListing: (payload: Record<string, unknown>) =>
      request<ListingDetail>("/api/host/listings", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateListing: (id: number, payload: Record<string, unknown>) =>
      request<ListingDetail>(`/api/host/listings/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    deleteListing: (id: number) =>
      request<void>(`/api/host/listings/${id}`, {
        method: "DELETE",
      }),
    bookings: () => request<Booking[]>("/api/host/bookings"),
    updateBookingStatus: (id: number, status: "confirmed" | "cancelled" | "completed") =>
      request<Booking>(`/api/host/bookings/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
  },
  uploads: {
    image: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return request<{ url: string; filename: string }>("/api/uploads", {
        method: "POST",
        body: formData,
      });
    },
  },
};
