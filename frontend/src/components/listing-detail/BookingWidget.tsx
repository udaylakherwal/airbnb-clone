"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronDown, ChevronUp, Minus, Plus, Star } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { computePriceBreakdown } from "@/lib/pricing";
import type { BookingQuote, ListingDetail } from "@/lib/types";
import { cn, diffNights, formatCurrency, getTodayIso } from "@/lib/utils";

interface BookingWidgetProps {
  listing: ListingDetail;
  checkIn: string;
  checkOut: string;
  onDatesChange: (checkIn: string, checkOut: string) => void;
}

export function BookingWidget({
  listing,
  checkIn,
  checkOut,
  onDatesChange,
}: BookingWidgetProps) {
  const router = useRouter();
  const { user, openAuthModal } = useAuth();
  const today = getTodayIso();

  const [adults, setAdults] = useState(() => Math.min(2, listing.max_guests));
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [guestsOpen, setGuestsOpen] = useState(false);

  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [quoting, setQuoting] = useState(false);

  const maxGuests = listing.max_guests;
  const totalGuests = adults + children;
  const isOwnListing = Boolean(user && user.id === listing.host_id);

  useEffect(() => {
    if (totalGuests > maxGuests) {
      setAdults(Math.min(adults, maxGuests));
      setChildren(0);
    }
  }, [maxGuests, totalGuests, adults]);

  useEffect(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setQuote(null);
      return;
    }

    let cancelled = false;
    setQuoting(true);
    api.bookings
      .quote({
        listing_id: listing.id,
        check_in: checkIn,
        check_out: checkOut,
        adults,
        children,
        infants,
      })
      .then((res) => {
        if (!cancelled) setQuote(res);
      })
      .catch(() => {
        if (!cancelled) setQuote(null);
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listing.id, checkIn, checkOut, adults, children, infants]);

  const localNights = checkIn && checkOut && checkOut > checkIn ? diffNights(checkIn, checkOut) : 5;
  const localBreakdown = computePriceBreakdown(
    listing.price_per_night,
    listing.cleaning_fee,
    localNights
  );

  const activeBreakdown = quote
    ? {
        nights: quote.nights,
        nightlyRate: quote.nightly_rate,
        subtotal: quote.subtotal,
        cleaningFee: quote.cleaning_fee,
        serviceFee: quote.service_fee,
        taxes: quote.taxes,
        totalPrice: quote.total_price,
      }
    : localBreakdown;

  const canReserve =
    Boolean(checkIn && checkOut && checkOut > checkIn) &&
    totalGuests <= maxGuests &&
    !isOwnListing &&
    (quote ? quote.is_available : true);

  const handleReserve = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!checkIn || !checkOut || checkOut <= checkIn) return;
    const params = new URLSearchParams({
      listingId: String(listing.id),
      checkIn,
      checkOut,
      adults: String(adults),
      children: String(children),
      infants: String(infants),
    });
    router.push(`/checkout?${params.toString()}`);
  };

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-[0_6px_24px_rgba(0,0,0,0.09)] dark:border-neutral-800 dark:bg-neutral-900">
      {/* Header Price + Rating */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <span className="text-2xl font-bold tabular-nums text-[#222222] dark:text-white">
            {formatCurrency(listing.price_per_night)}
          </span>{" "}
          <span className="text-sm text-[#6A6A6A] dark:text-neutral-400">night</span>
        </div>

        <div className="flex items-center gap-1 text-sm">
          <Star className="h-3.5 w-3.5 fill-current text-[#222222] dark:text-white" />
          <span className="font-semibold text-[#222222] dark:text-white">
            {listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}
          </span>
          <span className="text-[#6A6A6A] dark:text-neutral-400">
            · {listing.review_count} review{listing.review_count === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Date & Guest Box */}
      <div className="mt-5 overflow-hidden rounded-xl border border-neutral-400 dark:border-neutral-700">
        <div className="grid grid-cols-2 border-b border-neutral-400 dark:border-neutral-700">
          <div className="border-r border-neutral-400 px-3 py-2.5 dark:border-neutral-700">
            <label
              htmlFor="widget-checkin"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#222222] dark:text-neutral-300"
            >
              Check-in
            </label>
            <input
              id="widget-checkin"
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => {
                const nextIn = e.target.value;
                onDatesChange(nextIn, checkOut && nextIn >= checkOut ? "" : checkOut);
              }}
              className="mt-0.5 w-full bg-transparent text-xs font-medium text-[#222222] outline-none dark:text-white"
            />
          </div>
          <div className="px-3 py-2.5">
            <label
              htmlFor="widget-checkout"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#222222] dark:text-neutral-300"
            >
              Check-out
            </label>
            <input
              id="widget-checkout"
              type="date"
              min={checkIn || today}
              value={checkOut}
              onChange={(e) => onDatesChange(checkIn, e.target.value)}
              className="mt-0.5 w-full bg-transparent text-xs font-medium text-[#222222] outline-none dark:text-white"
            />
          </div>
        </div>

        {/* Guests Toggle */}
        <button
          type="button"
          onClick={() => setGuestsOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2.5 text-left"
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#222222] dark:text-neutral-300">
              Guests
            </div>
            <div className="text-sm font-medium text-[#222222] dark:text-white">
              {totalGuests} guest{totalGuests > 1 ? "s" : ""}
              {infants > 0 ? `, ${infants} infant${infants > 1 ? "s" : ""}` : ""}
            </div>
          </div>
          {guestsOpen ? (
            <ChevronUp className="h-4 w-4 text-neutral-600" />
          ) : (
            <ChevronDown className="h-4 w-4 text-neutral-600" />
          )}
        </button>

        {guestsOpen && (
          <div className="space-y-3 border-t border-neutral-200 bg-neutral-50 px-3.5 py-3 dark:border-neutral-800 dark:bg-neutral-950">
            {[
              {
                label: "Adults",
                sub: "Age 13+",
                val: adults,
                min: 1,
                canInc: totalGuests < maxGuests,
                onDec: () => setAdults((v) => Math.max(1, v - 1)),
                onInc: () => setAdults((v) => v + 1),
              },
              {
                label: "Children",
                sub: "Ages 2–12",
                val: children,
                min: 0,
                canInc: totalGuests < maxGuests,
                onDec: () => setChildren((v) => Math.max(0, v - 1)),
                onInc: () => setChildren((v) => v + 1),
              },
              {
                label: "Infants",
                sub: "Under 2",
                val: infants,
                min: 0,
                canInc: infants < 4,
                onDec: () => setInfants((v) => Math.max(0, v - 1)),
                onInc: () => setInfants((v) => v + 1),
              },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">{row.label}</div>
                  <div className="text-xs text-[#6A6A6A]">{row.sub}</div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={row.val <= row.min}
                    onClick={row.onDec}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-300 disabled:opacity-35 dark:border-neutral-700"
                    aria-label={`Remove ${row.label}`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-4 text-center text-sm font-semibold tabular-nums">
                    {row.val}
                  </span>
                  <button
                    type="button"
                    disabled={!row.canInc}
                    onClick={row.onInc}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-300 disabled:opacity-35 dark:border-neutral-700"
                    aria-label={`Add ${row.label}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            <p className="text-[11px] text-[#6A6A6A]">
              This place has a maximum of {maxGuests} guests (excluding infants).
            </p>
          </div>
        )}
      </div>

      {/* Conflict / Own-Listing Notice */}
      {isOwnListing && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>You are the host of this property. Switch to Guest mode to test booking it.</span>
        </div>
      )}

      {!isOwnListing && quote && !quote.is_available && quote.conflict_reason && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{quote.conflict_reason}</span>
        </div>
      )}

      {/* Reserve CTA */}
      <button
        type="button"
        disabled={!canReserve || quoting}
        onClick={handleReserve}
        className={cn(
          "btn-airbnb-gradient mt-4 w-full rounded-xl py-3.5 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        )}
      >
        {quoting
          ? "Checking availability..."
          : !checkIn || !checkOut
          ? "Select dates to reserve"
          : "Reserve"}
      </button>

      <p className="mt-2.5 text-center text-xs text-[#6A6A6A] dark:text-neutral-400">
        {user ? "You won't be charged yet" : "Sign in at checkout to confirm"}
      </p>

      {/* Price Breakdown */}
      <div className="mt-5 space-y-3 border-t border-neutral-200 pt-4 text-sm dark:border-neutral-800">
        <div className="flex justify-between text-[#222222] dark:text-neutral-200">
          <span className="underline">
            {formatCurrency(activeBreakdown.nightlyRate)} × {activeBreakdown.nights} night
            {activeBreakdown.nights > 1 ? "s" : ""}
          </span>
          <span className="tabular-nums">{formatCurrency(activeBreakdown.subtotal)}</span>
        </div>
        <div className="flex justify-between text-[#222222] dark:text-neutral-200">
          <span className="underline">Cleaning fee</span>
          <span className="tabular-nums">
            {formatCurrency(activeBreakdown.cleaningFee)}
          </span>
        </div>
        <div className="flex justify-between text-[#222222] dark:text-neutral-200">
          <span className="underline">Airbnb service fee</span>
          <span className="tabular-nums">
            {formatCurrency(activeBreakdown.serviceFee)}
          </span>
        </div>
        <div className="flex justify-between text-[#222222] dark:text-neutral-200">
          <span className="underline">Occupancy taxes</span>
          <span className="tabular-nums">{formatCurrency(activeBreakdown.taxes)}</span>
        </div>

        <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold text-[#222222] dark:border-neutral-800 dark:text-white">
          <span>Total</span>
          <span className="tabular-nums">
            {formatCurrency(activeBreakdown.totalPrice)}
          </span>
        </div>
      </div>
    </div>
  );
}
