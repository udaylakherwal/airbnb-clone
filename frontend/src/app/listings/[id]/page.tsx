"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import {
  Award,
  Bath,
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  Compass,
  DoorOpen,
  Droplets,
  Flame,
  Heart,
  KeyRound,
  Laptop,
  LayoutGrid,
  MessageSquare,
  Mountain,
  PawPrint,
  Share,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  UtensilsCrossed,
  WashingMachine,
  Waves,
  Wifi,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { ListingCard } from "@/components/listings/ListingCard";
import { AvailabilityCalendar } from "@/components/listing-detail/AvailabilityCalendar";
import { BookingWidget } from "@/components/listing-detail/BookingWidget";
import { PhotoGalleryModal } from "@/components/listing-detail/PhotoGalleryModal";
import { ReviewsSection } from "@/components/listing-detail/ReviewsSection";
import { Modal } from "@/components/ui/Modal";
import { SafeImage } from "@/components/ui/SafeImage";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import type {
  AvailabilityResponse,
  ListingCard as ListingCardType,
  ListingDetail,
  ReviewsResponse,
} from "@/lib/types";
import { cn, diffNights } from "@/lib/utils";

const ListingLocationMap = dynamic(
  () => import("@/components/listing-detail/ListingLocationMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center rounded-2xl bg-neutral-100 text-sm text-neutral-500 dark:bg-neutral-900">
        Loading neighborhood map...
      </div>
    ),
  }
);

const AMENITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Wifi,
  UtensilsCrossed,
  WashingMachine,
  Snowflake,
  Laptop,
  PawPrint,
  Car,
  Waves,
  Mountain,
  Droplets,
  Bath,
  Flame,
  Sun,
  Zap,
  KeyRound,
  ShieldCheck,
};

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = Number(params?.id);

  const { user, loading: authLoading, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [reviewsData, setReviewsData] = useState<ReviewsResponse | null>(null);
  const [similarListings, setSimilarListings] = useState<ListingCardType[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [amenitiesModalOpen, setAmenitiesModalOpen] = useState(false);
  const [messageModalOpen, setMessageModalOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!listingId || Number.isNaN(listingId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [detailRes, availRes, reviewsRes, similarRes] = await Promise.all([
        api.listings.detail(listingId),
        api.listings.availability(listingId),
        api.reviews.listByListing(listingId),
        api.listings.similar(listingId),
      ]);
      setListing(detailRes);
      setAvailability(availRes);
      setReviewsData(reviewsRes);
      setSimilarListings(similarRes);
      setNotFound(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      } else {
        showToast("Could not load listing details.", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [listingId, showToast]);

  useEffect(() => {
    if (authLoading) return;
    void fetchAll();
  }, [authLoading, fetchAll, user?.id]);

  const refreshReviews = async () => {
    try {
      const [detailRes, reviewsRes] = await Promise.all([
        api.listings.detail(listingId),
        api.reviews.listByListing(listingId),
      ]);
      setListing(detailRes);
      setReviewsData(reviewsRes);
    } catch {
      // Ignore silent refresh errors
    }
  };

  const handleToggleWishlist = async (id: number) => {
    if (!user) {
      openAuthModal("login");
      showToast("Log in to save stays to your wishlist.", "info");
      return;
    }
    try {
      const res = await api.wishlists.toggle(id);
      if (listing && listing.id === id) {
        setListing({ ...listing, is_wishlisted: res.is_wishlisted });
      }
      setSimilarListings((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, is_wishlisted: res.is_wishlisted } : item
        )
      );
      showToast(
        res.is_wishlisted ? "Saved to your Wishlists" : "Removed from Wishlists",
        res.is_wishlisted ? "success" : "info"
      );
    } catch {
      showToast("Could not update wishlist.", "error");
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      showToast("Listing link copied to clipboard");
    } catch {
      showToast("Share link ready in your browser address bar", "info");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar showSearchPill />
        <div className="mx-auto max-w-[1120px] animate-pulse space-y-6 px-4 py-8 sm:px-6">
          <div className="h-8 w-2/3 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          <div className="grid h-[420px] grid-cols-1 gap-2 overflow-hidden rounded-2xl md:grid-cols-4">
            <div className="col-span-2 row-span-2 bg-neutral-200 dark:bg-neutral-800" />
            <div className="hidden bg-neutral-200 md:block dark:bg-neutral-800" />
            <div className="hidden bg-neutral-200 md:block dark:bg-neutral-800" />
            <div className="hidden bg-neutral-200 md:block dark:bg-neutral-800" />
            <div className="hidden bg-neutral-200 md:block dark:bg-neutral-800" />
          </div>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="h-6 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-28 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="h-80 rounded-2xl bg-neutral-200 lg:col-span-5 dark:bg-neutral-800" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !listing) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar showSearchPill />
        <div className="mx-auto flex flex-1 flex-col items-center justify-center px-4 text-center">
          <h1 className="text-2xl font-bold">Stay not found</h1>
          <p className="mt-2 text-sm text-[#6A6A6A]">
            This listing may have been removed or is no longer active.
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="btn-airbnb-gradient mt-6 rounded-xl px-6 py-3 text-sm font-semibold text-white"
          >
            Back to Explore
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const galleryImages =
    listing.images.length > 0
      ? listing.images
      : [{ id: 0, url: FALLBACK_LISTING_IMAGE, caption: listing.title, display_order: 0 }];
  const hero = galleryImages[0];
  const gridExtras = [1, 2, 3, 4].map(
    (idx) => galleryImages[idx % galleryImages.length]
  );

  const selectedNights =
    checkIn && checkOut && checkOut > checkIn ? diffNights(checkIn, checkOut) : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pb-24 pt-6 sm:px-6">
        {/* Title & Action Bar */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#222222] sm:text-[28px] dark:text-white">
              {listing.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-[#222222] dark:text-neutral-300">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="h-4 w-4 fill-current" />
                {listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}
              </span>
              <span>·</span>
              <a href="#reviews" className="font-semibold underline">
                {listing.review_count} review{listing.review_count === 1 ? "" : "s"}
              </a>
              {listing.host.is_superhost && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Award className="h-4 w-4 text-[#FF385C]" />
                    Superhost
                  </span>
                </>
              )}
              <span>·</span>
              <span className="font-medium underline">
                {listing.city}
                {listing.state ? `, ${listing.state}` : ""}, {listing.country}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold underline transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Share className="h-4 w-4" />
              Share
            </button>
            <button
              type="button"
              onClick={() => handleToggleWishlist(listing.id)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold underline transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Heart
                className={cn(
                  "h-4 w-4",
                  listing.is_wishlisted
                    ? "fill-[#FF385C] text-[#FF385C]"
                    : "text-[#222222] dark:text-white"
                )}
              />
              {listing.is_wishlisted ? "Saved" : "Save"}
            </button>
          </div>
        </div>

        {/* 5-Photo Bento Gallery */}
        <div className="relative mt-5 grid grid-cols-1 gap-2 overflow-hidden rounded-2xl md:h-[430px] md:grid-cols-4 md:grid-rows-2">
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="group relative aspect-[4/3] overflow-hidden md:col-span-2 md:row-span-2 md:aspect-auto"
          >
            <SafeImage
              src={hero.url}
              alt={hero.caption || listing.title}
              className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
            />
          </button>

          {gridExtras.map((img, idx) => (
            <button
              key={`${img.id}-${idx}`}
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="group relative hidden overflow-hidden md:block"
            >
              <SafeImage
                src={img.url}
                alt={img.caption || `${listing.title} view ${idx + 2}`}
                className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
              />
            </button>
          ))}

          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="absolute bottom-4 right-4 flex items-center gap-2 rounded-xl border border-neutral-900 bg-white px-4 py-2 text-xs font-semibold text-[#222222] shadow-md transition hover:bg-neutral-100"
          >
            <LayoutGrid className="h-4 w-4" />
            Show all photos
          </button>
        </div>

        {/* Main 2-Column Details + Sticky Booking Card */}
        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Content */}
          <div className="space-y-8 lg:col-span-7">
            {/* Property Overview & Host Strip */}
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <div>
                <h2 className="text-xl font-semibold text-[#222222] sm:text-2xl dark:text-white">
                  {listing.property_type} in {listing.city}, {listing.country}
                </h2>
                <p className="mt-1 text-sm text-[#222222] dark:text-neutral-300">
                  {listing.max_guests} guests · {listing.bedrooms} bedroom
                  {listing.bedrooms === 1 ? "" : "s"} · {listing.beds} bed
                  {listing.beds === 1 ? "" : "s"} · {listing.bathrooms} bath
                  {listing.bathrooms === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            {/* Host Card */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <div className="flex items-center gap-4">
                <Avatar
                  src={listing.host.avatar_url}
                  name={listing.host.name}
                  className="h-12 w-12"
                  textClassName="text-base"
                />
                <div>
                  <div className="font-semibold text-[#222222] dark:text-white">
                    Hosted by {listing.host.name}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#6A6A6A] dark:text-neutral-400">
                    <span>{listing.host.is_superhost ? "Superhost" : "Verified Host"}</span>
                    <span>·</span>
                    <span>Category: {listing.category}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMessageModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-[#222222] transition hover:border-neutral-900 dark:border-neutral-700 dark:text-white"
              >
                <MessageSquare className="h-4 w-4" />
                Message host
              </button>
            </div>

            {/* Airbnb Key Highlights */}
            <div className="space-y-5 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <div className="flex items-start gap-4">
                <DoorOpen className="mt-0.5 h-6 w-6 shrink-0 text-[#222222] dark:text-neutral-200" />
                <div>
                  <div className="font-semibold">Self check-in</div>
                  <div className="text-sm text-[#6A6A6A] dark:text-neutral-400">
                    Check yourself in smoothly after {listing.check_in_time}.
                  </div>
                </div>
              </div>

              {listing.host.is_superhost && (
                <div className="flex items-start gap-4">
                  <Award className="mt-0.5 h-6 w-6 shrink-0 text-[#FF385C]" />
                  <div>
                    <div className="font-semibold">
                      {listing.host.name} is a Superhost
                    </div>
                    <div className="text-sm text-[#6A6A6A] dark:text-neutral-400">
                      Superhosts are experienced, highly rated hosts committed to memorable stays.
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-4">
                <Calendar className="mt-0.5 h-6 w-6 shrink-0 text-[#222222] dark:text-neutral-200" />
                <div>
                  <div className="font-semibold">Free cancellation before check-in</div>
                  <div className="text-sm text-[#6A6A6A] dark:text-neutral-400">
                    Cancel directly from My Trips anytime before your stay begins.
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-3 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <h3 className="text-xl font-semibold">About this space</h3>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#222222] dark:text-neutral-300">
                {listing.description}
              </p>
              {listing.host.bio && (
                <p className="rounded-xl bg-[#F7F7F7] p-4 text-sm text-[#6A6A6A] dark:bg-neutral-900 dark:text-neutral-400">
                  <strong className="text-[#222222] dark:text-neutral-200">
                    Host note:
                  </strong>{" "}
                  {listing.host.bio}
                </p>
              )}
            </div>

            {/* Sleeping Arrangements */}
            <div className="space-y-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <h3 className="text-xl font-semibold">Where you&apos;ll sleep</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {Array.from({ length: Math.max(1, listing.bedrooms) }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800"
                  >
                    <BedDouble className="h-6 w-6 text-[#222222] dark:text-neutral-200" />
                    <div className="mt-3 text-sm font-semibold">
                      Bedroom {idx + 1}
                    </div>
                    <div className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                      {idx === 0 ? "1 king bed" : "1 queen bed"}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Amenities */}
            <div className="space-y-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <h3 className="text-xl font-semibold">What this place offers</h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {listing.amenities.slice(0, 8).map((amenity) => {
                  const Icon = AMENITY_ICONS[amenity.icon] || Sparkles;
                  return (
                    <div key={amenity.id} className="flex items-center gap-3.5 text-sm">
                      <Icon className="h-5 w-5 text-[#222222] dark:text-neutral-300" />
                      <span>{amenity.name}</span>
                    </div>
                  );
                })}
              </div>
              {listing.amenities.length > 8 && (
                <button
                  type="button"
                  onClick={() => setAmenitiesModalOpen(true)}
                  className="mt-2 rounded-xl border border-neutral-900 px-5 py-2.5 text-sm font-semibold transition hover:bg-neutral-100 dark:border-neutral-600 dark:hover:bg-neutral-800"
                >
                  Show all {listing.amenities.length} amenities
                </button>
              )}
            </div>

            {/* Availability Calendar */}
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-semibold">
                  {selectedNights > 0
                    ? `${selectedNights} night${selectedNights > 1 ? "s" : ""} in ${listing.city}`
                    : "Select check-in date"}
                </h3>
                <p className="mt-1 text-sm text-[#6A6A6A] dark:text-neutral-400">
                  {checkIn && checkOut
                    ? `${checkIn} to ${checkOut}`
                    : "Add your travel dates for exact pricing and availability"}
                </p>
              </div>
              <AvailabilityCalendar
                blockedDates={availability?.blocked_dates || []}
                checkIn={checkIn}
                checkOut={checkOut}
                onSelectRange={(nextIn, nextOut) => {
                  setCheckIn(nextIn);
                  setCheckOut(nextOut);
                }}
              />
            </div>
          </div>

          {/* Right Sticky Reserve Widget */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <BookingWidget
                listing={listing}
                checkIn={checkIn}
                checkOut={checkOut}
                onDatesChange={(nextIn, nextOut) => {
                  setCheckIn(nextIn);
                  setCheckOut(nextOut);
                }}
              />
            </div>
          </div>
        </div>

        {/* Reviews */}
        {reviewsData && (
          <ReviewsSection
            listingId={listing.id}
            hostId={listing.host_id}
            reviewsData={reviewsData}
            onReviewAdded={refreshReviews}
          />
        )}

        {/* Neighborhood Map */}
        <section className="space-y-4 border-t border-neutral-200 py-10 dark:border-neutral-800">
          <h3 className="text-xl font-semibold">Where you&apos;ll be</h3>
          <p className="text-sm text-[#6A6A6A] dark:text-neutral-400">
            {listing.address}, {listing.city}
            {listing.state ? `, ${listing.state}` : ""}, {listing.country}
          </p>
          <ListingLocationMap
            latitude={listing.latitude}
            longitude={listing.longitude}
            title={listing.title}
          />
        </section>

        {/* Things to Know */}
        <section className="border-t border-neutral-200 py-10 dark:border-neutral-800">
          <h3 className="text-xl font-semibold">Things to know</h3>
          <div className="mt-5 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="space-y-2 text-sm">
              <h4 className="font-semibold">House rules</h4>
              <p className="text-[#6A6A6A] dark:text-neutral-400">
                Check-in after {listing.check_in_time}
              </p>
              <p className="text-[#6A6A6A] dark:text-neutral-400">
                Checkout before {listing.check_out_time}
              </p>
              <p className="text-[#6A6A6A] dark:text-neutral-400">
                {listing.max_guests} guests maximum
              </p>
              {listing.house_rules && (
                <p className="pt-1 text-[#222222] dark:text-neutral-300">
                  {listing.house_rules}
                </p>
              )}
            </div>

            <div className="space-y-2 text-sm">
              <h4 className="font-semibold">Safety & verification</h4>
              <p className="flex items-center gap-1.5 text-[#6A6A6A] dark:text-neutral-400">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Smoke & CO detectors installed
              </p>
              <p className="text-[#6A6A6A] dark:text-neutral-400">
                Host identity verified (ID verification badge)
              </p>
            </div>

            <div className="space-y-2 text-sm">
              <h4 className="font-semibold">Cancellation policy</h4>
              <p className="text-[#6A6A6A] dark:text-neutral-400">
                Free cancellation before check-in. Manage or cancel anytime from your Trips page.
              </p>
            </div>
          </div>
        </section>

        {/* Similar Stays */}
        {similarListings.length > 0 && (
          <section className="border-t border-neutral-200 pt-10 dark:border-neutral-800">
            <h3 className="mb-6 text-xl font-semibold">Similar stays to explore</h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {similarListings.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Modals */}
      <PhotoGalleryModal
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        title={listing.title}
        images={galleryImages}
      />

      <Modal
        open={amenitiesModalOpen}
        onClose={() => setAmenitiesModalOpen(false)}
        title="What this place offers"
      >
        <div className="space-y-4">
          {listing.amenities.map((amenity) => {
            const Icon = AMENITY_ICONS[amenity.icon] || Sparkles;
            return (
              <div
                key={amenity.id}
                className="flex items-center gap-4 border-b border-neutral-100 pb-3 text-sm last:border-b-0 dark:border-neutral-800"
              >
                <Icon className="h-5 w-5 text-[#222222] dark:text-neutral-200" />
                <div>
                  <div className="font-medium">{amenity.name}</div>
                  <div className="text-xs text-[#6A6A6A]">{amenity.category}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      <Modal
        open={messageModalOpen}
        onClose={() => setMessageModalOpen(false)}
        title={`Message ${listing.host.name}`}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-[#FF385C] dark:bg-rose-950/60">
            <Compass className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold">Guest–Host Messaging Coming Soon</h3>
          <p className="text-sm text-[#6A6A6A] dark:text-neutral-400">
            Real-time chat threads with hosts are on our roadmap. You can include any check-in questions or special requests directly during checkout when reserving your stay!
          </p>
          <button
            type="button"
            onClick={() => setMessageModalOpen(false)}
            className="w-full rounded-xl bg-[#222222] py-2.5 text-sm font-semibold text-white dark:bg-[#FF385C]"
          >
            Got it
          </button>
        </div>
      </Modal>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
