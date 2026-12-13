"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SafeImage } from "@/components/ui/SafeImage";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import type { Booking, BookingQuote, ListingDetail } from "@/lib/types";
import { cn, formatCurrency, formatFullDate } from "@/lib/utils";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const listingId = Number(searchParams.get("listingId"));
  const checkIn = searchParams.get("checkIn") || "";
  const checkOut = searchParams.get("checkOut") || "";
  const adults = Number(searchParams.get("adults") || 2);
  const children = Number(searchParams.get("children") || 0);
  const infants = Number(searchParams.get("infants") || 0);

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"4242" | "8819">("4242");
  const [specialRequests, setSpecialRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!listingId || !checkIn || !checkOut) {
      setLoading(false);
      return;
    }
    Promise.all([
      api.listings.detail(listingId),
      api.bookings.quote({
        listing_id: listingId,
        check_in: checkIn,
        check_out: checkOut,
        adults,
        children,
        infants,
      }),
    ])
      .then(([detailRes, quoteRes]) => {
        setListing(detailRes);
        setQuote(quoteRes);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Could not prepare checkout.");
      })
      .finally(() => setLoading(false));
  }, [listingId, checkIn, checkOut, adults, children, infants, user?.id]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const booking = await api.bookings.create({
        listing_id: listingId,
        check_in: checkIn,
        check_out: checkOut,
        adults,
        children,
        infants,
        payment_method_last4: paymentMethod,
        special_requests: specialRequests || undefined,
      });
      setConfirmedBooking(booking);
      showToast("Reservation confirmed! Have a wonderful trip.");
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Failed to complete reservation.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen">
        <Navbar showSearchPill={false} />
        <div className="mx-auto max-w-5xl animate-pulse px-4 py-12">
          <div className="h-8 w-64 rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="h-80 rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-80 rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
          </div>
        </div>
      </div>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar showSearchPill={false} />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-14">
          <div className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-3 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  Reservation Confirmed
                </p>
                <h1 className="text-2xl font-bold text-[#222222] dark:text-white">
                  You&apos;re going to {confirmedBooking.listing.city}!
                </h1>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-neutral-50 p-4 sm:flex-row dark:bg-neutral-800/60">
              <SafeImage
                src={confirmedBooking.listing.cover_image || FALLBACK_LISTING_IMAGE}
                alt={confirmedBooking.listing.title}
                className="h-28 w-full rounded-xl object-cover sm:w-36"
              />
              <div className="flex-1 space-y-1 text-sm">
                <div className="inline-block rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#FF385C] shadow-sm dark:bg-neutral-900">
                  Confirmation #{confirmedBooking.confirmation_code}
                </div>
                <div className="font-semibold text-[#222222] dark:text-white">
                  {confirmedBooking.listing.title}
                </div>
                <div className="text-[#6A6A6A] dark:text-neutral-400">
                  {formatFullDate(confirmedBooking.check_in)} –{" "}
                  {formatFullDate(confirmedBooking.check_out)} ({confirmedBooking.nights}{" "}
                  nights)
                </div>
                <div className="font-semibold text-[#222222] dark:text-white">
                  Total paid: {formatCurrency(confirmedBooking.total_price)}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/trips"
                className="btn-airbnb-gradient flex-1 rounded-xl py-3 text-center text-sm font-semibold text-white"
              >
                View My Trips
              </Link>
              <Link
                href="/"
                className="flex-1 rounded-xl border border-neutral-300 py-3 text-center text-sm font-semibold text-[#222222] transition hover:bg-neutral-50 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800"
              >
                Explore more stays
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!listing || !quote) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar showSearchPill={false} />
        <div className="mx-auto flex flex-1 flex-col items-center justify-center px-4 text-center">
          <h1 className="text-2xl font-bold">Missing trip details</h1>
          <p className="mt-2 text-sm text-[#6A6A6A]">
            {error || "Please select a listing and valid check-in/check-out dates first."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="btn-airbnb-gradient mt-6 rounded-xl px-6 py-3 text-sm font-semibold text-white"
          >
            Browse stays
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const totalGuests = adults + children;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill={false} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <Link
            href={`/listings/${listing.id}`}
            className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Back to listing"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-2xl font-bold sm:text-3xl">Confirm and pay</h1>
        </div>

        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Left Checkout Form */}
          <form onSubmit={handleConfirm} className="space-y-8 md:col-span-7">
            {/* Your Trip */}
            <section className="space-y-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <h2 className="text-xl font-semibold">Your trip</h2>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-neutral-500" />
                  <div>
                    <div className="font-semibold">Dates</div>
                    <div className="text-[#6A6A6A] dark:text-neutral-400">
                      {formatFullDate(checkIn)} – {formatFullDate(checkOut)} ({quote.nights}{" "}
                      nights)
                    </div>
                  </div>
                </div>
                <Link
                  href={`/listings/${listing.id}`}
                  className="font-semibold underline"
                >
                  Edit
                </Link>
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-neutral-500" />
                  <div>
                    <div className="font-semibold">Guests</div>
                    <div className="text-[#6A6A6A] dark:text-neutral-400">
                      {totalGuests} guest{totalGuests > 1 ? "s" : ""}
                      {infants > 0 ? `, ${infants} infant${infants > 1 ? "s" : ""}` : ""}
                    </div>
                  </div>
                </div>
                <Link
                  href={`/listings/${listing.id}`}
                  className="font-semibold underline"
                >
                  Edit
                </Link>
              </div>
            </section>

            {/* Mocked Payment Method */}
            <section className="space-y-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Pay with</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                  <Lock className="h-3 w-3" />
                  Demo Mocked Checkout
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    last4: "4242" as const,
                    label: "Visa ending in 4242",
                    sub: "Instant demo approval · No real card charged",
                  },
                  {
                    last4: "8819" as const,
                    label: "Mastercard ending in 8819",
                    sub: "Instant demo approval · Mocked payment gateway",
                  },
                ].map((opt) => (
                  <label
                    key={opt.last4}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-xl border p-4 transition",
                      paymentMethod === opt.last4
                        ? "border-neutral-900 bg-neutral-50 dark:border-white dark:bg-neutral-800"
                        : "border-neutral-300 dark:border-neutral-700"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <CreditCard className="h-5 w-5 text-[#FF385C]" />
                      <div>
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                          {opt.sub}
                        </div>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === opt.last4}
                      onChange={() => setPaymentMethod(opt.last4)}
                      className="h-4 w-4 accent-[#FF385C]"
                    />
                  </label>
                ))}
              </div>
            </section>

            {/* Special Requests */}
            <section className="space-y-3 border-b border-neutral-200 pb-6 dark:border-neutral-800">
              <h2 className="text-xl font-semibold">Message the host (optional)</h2>
              <p className="text-sm text-[#6A6A6A] dark:text-neutral-400">
                Let {listing.host.name} know your arrival time or any helpful notes.
              </p>
              <textarea
                rows={3}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Hi! We expect to arrive around 4:00 PM..."
                className="w-full rounded-xl border border-neutral-300 bg-white p-3.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              />
            </section>

            {/* Validation / Availability Errors */}
            {(error || !quote.is_available) && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
                {error || quote.conflict_reason}
              </div>
            )}

            {!user ? (
              <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-900">
                <p className="text-sm font-semibold">Log in or sign up to book</p>
                <p className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                  Sign in with your account or use 1-click Demo Guest access to confirm this reservation.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="btn-airbnb-gradient w-full rounded-xl py-3 text-sm font-semibold text-white"
                >
                  Log in to confirm and pay
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting || !quote.is_available}
                className="btn-airbnb-gradient w-full rounded-xl py-4 text-base font-bold text-white shadow-lg disabled:opacity-50"
              >
                {submitting ? "Confirming reservation..." : "Confirm and pay"}
              </button>
            )}
          </form>

          {/* Right Sticky Summary Card */}
          <div className="md:col-span-5">
            <div className="sticky top-28 space-y-5 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex gap-4 border-b border-neutral-200 pb-5 dark:border-neutral-800">
                <SafeImage
                  src={listing.images[0]?.url || FALLBACK_LISTING_IMAGE}
                  alt={listing.title}
                  className="h-24 w-28 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 space-y-1">
                  <div className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                    {listing.property_type} in {listing.city}
                  </div>
                  <div className="line-clamp-2 text-sm font-semibold text-[#222222] dark:text-white">
                    {listing.title}
                  </div>
                  <div className="flex items-center gap-1 text-xs font-medium">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    <span>
                      {listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}
                    </span>
                    <span className="text-[#6A6A6A]">
                      ({listing.review_count} reviews)
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <h3 className="text-lg font-semibold">Price details</h3>
                <div className="flex justify-between">
                  <span>
                    {formatCurrency(quote.nightly_rate)} × {quote.nights} nights
                  </span>
                  <span className="tabular-nums">{formatCurrency(quote.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cleaning fee</span>
                  <span className="tabular-nums">
                    {formatCurrency(quote.cleaning_fee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Airbnb service fee</span>
                  <span className="tabular-nums">
                    {formatCurrency(quote.service_fee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Taxes</span>
                  <span className="tabular-nums">{formatCurrency(quote.taxes)}</span>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold dark:border-neutral-800">
                  <span>Total (USD)</span>
                  <span className="tabular-nums">
                    {formatCurrency(quote.total_price)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-neutral-50 p-3 text-xs text-[#6A6A6A] dark:bg-neutral-800 dark:text-neutral-400">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  AirCover included. Your dates are locked immediately in our database upon confirmation.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Preparing checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
