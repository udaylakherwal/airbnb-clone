"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, List, Map as MapIcon, X } from "lucide-react";
import { Navbar, type NavbarSearchState } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { CategoryBar } from "@/components/listings/CategoryBar";
import { ListingCard } from "@/components/listings/ListingCard";
import { ListingGridSkeleton } from "@/components/listings/ListingGridSkeleton";
import { FiltersModal } from "@/components/listings/FiltersModal";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";
import type { Amenity, ListingCard as ListingCardType, SearchFilters } from "@/lib/types";
import { cn, diffNights, formatDateRange } from "@/lib/utils";

const ExploreMap = dynamic(() => import("@/components/listings/ExploreMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-2xl bg-neutral-100 text-sm text-neutral-500 dark:bg-neutral-900">
      Loading interactive map...
    </div>
  ),
});

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [listings, setListings] = useState<ListingCardType[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [amenitiesCatalog, setAmenitiesCatalog] = useState<Amenity[]>([]);
  const [filtersModalOpen, setFiltersModalOpen] = useState(false);
  const [showTotalBeforeTaxes, setShowTotalBeforeTaxes] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [hoveredListingId, setHoveredListingId] = useState<number | null>(null);

  const [filters, setFilters] = useState<SearchFilters>(() => ({
    location: searchParams.get("location") || undefined,
    check_in: searchParams.get("checkIn") || undefined,
    check_out: searchParams.get("checkOut") || undefined,
    guests: searchParams.get("guests") ? Number(searchParams.get("guests")) : undefined,
    category: searchParams.get("category") || "All",
    property_type: searchParams.get("propertyType") || undefined,
    min_price: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
    max_price: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
    bedrooms: searchParams.get("bedrooms") ? Number(searchParams.get("bedrooms")) : undefined,
    beds: searchParams.get("beds") ? Number(searchParams.get("beds")) : undefined,
    bathrooms: searchParams.get("bathrooms") ? Number(searchParams.get("bathrooms")) : undefined,
    min_rating: searchParams.get("minRating") ? Number(searchParams.get("minRating")) : undefined,
    superhost: searchParams.get("superhost") === "true" || undefined,
    amenities: searchParams.get("amenities")
      ? searchParams.get("amenities")!.split(",").filter(Boolean)
      : undefined,
    sort: searchParams.get("sort") || "recommended",
    page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
    limit: 12,
  }));

  const [guestsBreakdown, setGuestsBreakdown] = useState({
    adults: filters.guests || 1,
    children: 0,
    infants: 0,
  });

  const searchParamsKey = searchParams.toString();
  useEffect(() => {
    const parsed: SearchFilters = {
      location: searchParams.get("location") || undefined,
      check_in: searchParams.get("checkIn") || undefined,
      check_out: searchParams.get("checkOut") || undefined,
      guests: searchParams.get("guests") ? Number(searchParams.get("guests")) : undefined,
      category: searchParams.get("category") || "All",
      property_type: searchParams.get("propertyType") || undefined,
      min_price: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
      max_price: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
      bedrooms: searchParams.get("bedrooms") ? Number(searchParams.get("bedrooms")) : undefined,
      beds: searchParams.get("beds") ? Number(searchParams.get("beds")) : undefined,
      bathrooms: searchParams.get("bathrooms") ? Number(searchParams.get("bathrooms")) : undefined,
      min_rating: searchParams.get("minRating") ? Number(searchParams.get("minRating")) : undefined,
      superhost: searchParams.get("superhost") === "true" || undefined,
      amenities: searchParams.get("amenities")
        ? searchParams.get("amenities")!.split(",").filter(Boolean)
        : undefined,
      sort: searchParams.get("sort") || "recommended",
      page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
      limit: 12,
    };
    setFilters((prev) =>
      JSON.stringify(prev) === JSON.stringify(parsed) ? prev : parsed
    );
  }, [searchParamsKey, searchParams]);

  useEffect(() => {
    api.listings
      .amenities()
      .then(setAmenitiesCatalog)
      .catch(() => {});
  }, []);

  const syncUrl = useCallback(
    (next: SearchFilters) => {
      const params = new URLSearchParams();
      if (next.location) params.set("location", next.location);
      if (next.check_in) params.set("checkIn", next.check_in);
      if (next.check_out) params.set("checkOut", next.check_out);
      if (next.guests && next.guests > 0) params.set("guests", String(next.guests));
      if (next.category && next.category !== "All") params.set("category", next.category);
      if (next.property_type) params.set("propertyType", next.property_type);
      if (next.min_price !== undefined) params.set("minPrice", String(next.min_price));
      if (next.max_price !== undefined) params.set("maxPrice", String(next.max_price));
      if (next.bedrooms) params.set("bedrooms", String(next.bedrooms));
      if (next.beds) params.set("beds", String(next.beds));
      if (next.bathrooms) params.set("bathrooms", String(next.bathrooms));
      if (next.min_rating) params.set("minRating", String(next.min_rating));
      if (next.superhost) params.set("superhost", "true");
      if (next.amenities && next.amenities.length > 0) {
        params.set("amenities", next.amenities.join(","));
      }
      if (next.sort && next.sort !== "recommended") params.set("sort", next.sort);
      if (next.page && next.page > 1) params.set("page", String(next.page));

      const qs = params.toString();
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [router]
  );

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listings.search(filters);
      setListings(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Failed to load stays.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    if (authLoading) return;
    void loadListings();
  }, [authLoading, loadListings, user?.id]);

  const updateFilters = useCallback(
    (patch: Partial<SearchFilters>) => {
      setFilters((prev) => {
        const next = { ...prev, ...patch };
        syncUrl(next);
        return next;
      });
    },
    [syncUrl]
  );

  const resetAllFilters = useCallback(() => {
    const clean: SearchFilters = {
      category: "All",
      sort: "recommended",
      page: 1,
      limit: 12,
    };
    setGuestsBreakdown({ adults: 1, children: 0, infants: 0 });
    setFilters(clean);
    syncUrl(clean);
  }, [syncUrl]);

  const handleNavbarSearch = (nextSearch: NavbarSearchState) => {
    setGuestsBreakdown({
      adults: nextSearch.adults,
      children: nextSearch.children,
      infants: nextSearch.infants,
    });
    const totalGuests = nextSearch.adults + nextSearch.children;
    updateFilters({
      location: nextSearch.location || undefined,
      check_in: nextSearch.checkIn || undefined,
      check_out: nextSearch.checkOut || undefined,
      guests: totalGuests > 1 ? totalGuests : undefined,
      page: 1,
    });
  };

  const handleToggleWishlist = async (listingId: number) => {
    if (!user) {
      openAuthModal("login");
      showToast("Log in to save stays to your wishlist.", "info");
      return;
    }

    setListings((prev) =>
      prev.map((item) =>
        item.id === listingId ? { ...item, is_wishlisted: !item.is_wishlisted } : item
      )
    );

    try {
      const res = await api.wishlists.toggle(listingId);
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId ? { ...item, is_wishlisted: res.is_wishlisted } : item
        )
      );
      showToast(
        res.is_wishlisted ? "Saved to your Wishlists" : "Removed from Wishlists",
        res.is_wishlisted ? "success" : "info"
      );
    } catch (err) {
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId ? { ...item, is_wishlisted: !item.is_wishlisted } : item
        )
      );
      showToast(
        err instanceof ApiError ? err.message : "Could not update wishlist.",
        "error"
      );
    }
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.min_price !== undefined || filters.max_price !== undefined) count++;
    if (filters.property_type) count++;
    if (filters.bedrooms) count++;
    if (filters.beds) count++;
    if (filters.bathrooms) count++;
    if (filters.min_rating) count++;
    if (filters.superhost) count++;
    if (filters.amenities && filters.amenities.length > 0) count += filters.amenities.length;
    if (filters.sort && filters.sort !== "recommended") count++;
    return count;
  }, [filters]);

  const stayNights =
    filters.check_in && filters.check_out
      ? Math.max(1, diffNights(filters.check_in, filters.check_out))
      : 5;

  const hasSearchCriteria = Boolean(
    filters.location ||
      (filters.check_in && filters.check_out) ||
      (filters.guests && filters.guests > 1) ||
      (filters.category && filters.category !== "All") ||
      activeFilterCount > 0
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        showSearchPill
        searchState={{
          location: filters.location || "",
          checkIn: filters.check_in || "",
          checkOut: filters.check_out || "",
          adults: guestsBreakdown.adults,
          children: guestsBreakdown.children,
          infants: guestsBreakdown.infants,
        }}
        onSearchSubmit={handleNavbarSearch}
        onResetExplore={resetAllFilters}
      />

      <CategoryBar
        selectedCategory={filters.category || "All"}
        onSelectCategory={(category) => updateFilters({ category, page: 1 })}
        activeFilterCount={activeFilterCount}
        onOpenFilters={() => setFiltersModalOpen(true)}
        showTotalBeforeTaxes={showTotalBeforeTaxes}
        onToggleTotalBeforeTaxes={() => setShowTotalBeforeTaxes((v) => !v)}
      />

      <main className="mx-auto w-full max-w-[1760px] flex-1 px-4 pb-24 pt-6 sm:px-6 md:px-10 xl:px-20">
        {/* Search Summary & Active Chips */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-[#222222] dark:text-neutral-100">
              {loading
                ? "Finding stays..."
                : `${total} ${total === 1 ? "stay" : "stays"} available`}
            </span>

            {filters.location && (
              <button
                type="button"
                onClick={() => updateFilters({ location: undefined, page: 1 })}
                className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-[#222222] hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200"
              >
                <span>In {filters.location}</span>
                <X className="h-3 w-3" />
              </button>
            )}

            {filters.check_in && filters.check_out && (
              <button
                type="button"
                onClick={() =>
                  updateFilters({ check_in: undefined, check_out: undefined, page: 1 })
                }
                className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-[#222222] hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200"
              >
                <span>{formatDateRange(filters.check_in, filters.check_out)}</span>
                <X className="h-3 w-3" />
              </button>
            )}

            {filters.guests && filters.guests > 1 && (
              <button
                type="button"
                onClick={() => {
                  setGuestsBreakdown({ adults: 1, children: 0, infants: 0 });
                  updateFilters({ guests: undefined, page: 1 });
                }}
                className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-[#222222] hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200"
              >
                <span>{filters.guests} guests</span>
                <X className="h-3 w-3" />
              </button>
            )}

            {hasSearchCriteria && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#FF385C] underline underline-offset-2"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Listings + Optional Split Map View */}
        {loading ? (
          <ListingGridSkeleton count={12} />
        ) : listings.length === 0 ? (
          <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-3xl border border-neutral-200 bg-neutral-50/70 p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="text-xl font-bold text-[#222222] dark:text-white">
              No exact matches
            </h2>
            <p className="mt-2 text-sm text-[#6A6A6A] dark:text-neutral-400">
              Try adjusting your destination, shifting travel dates, or removing a few filters to explore more unique stays.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-6 rounded-xl bg-[#222222] px-6 py-3 text-sm font-semibold text-white transition hover:bg-black dark:bg-[#FF385C]"
            >
              Remove all filters
            </button>
          </div>
        ) : (
          <div
            className={cn(
              showMap
                ? "grid grid-cols-1 gap-6 lg:grid-cols-12"
                : "block"
            )}
          >
            <div className={cn(showMap ? "lg:col-span-7" : "w-full")}>
              <div
                className={cn(
                  "grid gap-x-6 gap-y-10",
                  showMap
                    ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
                )}
              >
                {listings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    nightsCount={stayNights}
                    showTotalBeforeTaxes={showTotalBeforeTaxes}
                    onToggleWishlist={handleToggleWishlist}
                    onHoverChange={setHoveredListingId}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={(filters.page || 1) <= 1}
                    onClick={() => {
                      updateFilters({ page: Math.max(1, (filters.page || 1) - 1) });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-[#222222] transition hover:border-neutral-900 disabled:opacity-35 dark:border-neutral-700 dark:text-white"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    const active = pageNum === (filters.page || 1);
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => {
                          updateFilters({ page: pageNum });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={cn(
                          "h-10 w-10 rounded-full text-sm font-semibold transition",
                          active
                            ? "bg-[#222222] text-white dark:bg-[#FF385C]"
                            : "text-[#222222] hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        )}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={(filters.page || 1) >= totalPages}
                    onClick={() => {
                      updateFilters({
                        page: Math.min(totalPages, (filters.page || 1) + 1),
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-[#222222] transition hover:border-neutral-900 disabled:opacity-35 dark:border-neutral-700 dark:text-white"
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {showMap && (
              <div className="h-[460px] lg:sticky lg:top-44 lg:col-span-5 lg:h-[calc(100vh-12rem)]">
                <ExploreMap
                  listings={listings}
                  hoveredListingId={hoveredListingId}
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Show Map / Show List Pill */}
      <button
        type="button"
        onClick={() => setShowMap((v) => !v)}
        className="fixed bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#222222] px-5 py-3 text-sm font-semibold text-white shadow-xl transition hover:scale-105 hover:bg-black md:bottom-8 dark:bg-white dark:text-[#222222]"
      >
        {showMap ? (
          <>
            <span>Show list</span>
            <List className="h-4 w-4" />
          </>
        ) : (
          <>
            <span>Show map</span>
            <MapIcon className="h-4 w-4" />
          </>
        )}
      </button>

      <FiltersModal
        open={filtersModalOpen}
        onClose={() => setFiltersModalOpen(false)}
        filters={filters}
        amenitiesCatalog={amenitiesCatalog}
        onApply={updateFilters}
        onClearAll={resetAllFilters}
      />

      <Footer />
      <MobileBottomNav />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading Airbnb...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
