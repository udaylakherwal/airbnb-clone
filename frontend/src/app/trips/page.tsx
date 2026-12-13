"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Compass, MapPin, Users } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { Modal } from "@/components/ui/Modal";
import { SafeImage } from "@/components/ui/SafeImage";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import type { Booking } from "@/lib/types";
import { cn, formatCurrency, formatFullDate, getTodayIso } from "@/lib/utils";

type TripsTab = "upcoming" | "past" | "cancelled";

export default function MyTripsPage() {
  const { user, loading: authLoading, openAuthModal, demoLogin } = useAuth();
  const { showToast } = useToast();

  const [trips, setTrips] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TripsTab>("upcoming");
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadTrips = useCallback(async () => {
    if (!user) {
      setTrips([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.bookings.myTrips();
      setTrips(data);
    } catch {
      showToast("Could not load your trips.", "error");
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (!authLoading) {
      void loadTrips();
    }
  }, [authLoading, loadTrips]);

  const today = getTodayIso();

  const grouped = useMemo(() => {
    const upcoming: Booking[] = [];
    const past: Booking[] = [];
    const cancelled: Booking[] = [];

    for (const trip of trips) {
      if (trip.status === "cancelled") {
        cancelled.push(trip);
      } else if (trip.status === "completed" || trip.check_out <= today) {
        past.push(trip);
      } else {
        upcoming.push(trip);
      }
    }
    return { upcoming, past, cancelled };
  }, [trips, today]);

  const visibleTrips = grouped[activeTab];

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await api.bookings.cancel(cancelTarget.id);
      setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showToast("Reservation cancelled. Dates are now available again.", "info");
      setCancelTarget(null);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not cancel booking.",
        "error"
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-10 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#222222] dark:text-white">
          Trips
        </h1>

        {!authLoading && !user ? (
          <div className="mt-8 rounded-3xl border border-neutral-200 bg-neutral-50 p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <Compass className="mx-auto h-10 w-10 text-[#FF385C]" />
            <h2 className="mt-4 text-xl font-bold">Sign in to view your trips</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6A6A6A] dark:text-neutral-400">
              Check upcoming reservations, review past stays, or cancel bookings anytime.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="btn-airbnb-gradient rounded-xl px-6 py-3 text-sm font-semibold text-white"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => demoLogin("guest")}
                className="rounded-xl border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-[#222222] hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
              >
                Instant Demo Guest
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Segmented Tabs */}
            <div className="mt-6 flex gap-2 border-b border-neutral-200 dark:border-neutral-800">
              {(
                [
                  { id: "upcoming", label: `Upcoming (${grouped.upcoming.length})` },
                  { id: "past", label: `Past (${grouped.past.length})` },
                  { id: "cancelled", label: `Cancelled (${grouped.cancelled.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "border-b-2 px-4 py-3 text-sm font-semibold transition",
                    activeTab === tab.id
                      ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                      : "border-transparent text-[#6A6A6A] hover:text-[#222222] dark:text-neutral-400"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="mt-6 space-y-4">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-44 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800"
                  />
                ))}
              </div>
            ) : visibleTrips.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-neutral-200 p-10 text-center dark:border-neutral-800">
                <h2 className="text-lg font-semibold">
                  No {activeTab} trips yet
                </h2>
                <p className="mt-1 text-sm text-[#6A6A6A] dark:text-neutral-400">
                  Time to dust off your bags and start planning your next adventure.
                </p>
                <Link
                  href="/"
                  className="btn-airbnb-gradient mt-5 inline-block rounded-xl px-6 py-3 text-sm font-semibold text-white"
                >
                  Start searching
                </Link>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {visibleTrips.map((trip) => (
                  <article
                    key={trip.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:shadow-md sm:flex-row dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <Link
                      href={`/listings/${trip.listing.id}`}
                      className="block h-52 w-full shrink-0 sm:h-auto sm:w-64"
                    >
                      <SafeImage
                        src={trip.listing.cover_image || FALLBACK_LISTING_IMAGE}
                        alt={trip.listing.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-bold text-[#222222] dark:bg-neutral-800 dark:text-neutral-200">
                            Code #{trip.confirmation_code}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-3 py-1 text-xs font-semibold capitalize",
                              trip.status === "confirmed"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : trip.status === "cancelled"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                            )}
                          >
                            {trip.status}
                          </span>
                        </div>

                        <Link
                          href={`/listings/${trip.listing.id}`}
                          className="mt-2 block text-lg font-bold text-[#222222] hover:underline dark:text-white"
                        >
                          {trip.listing.title}
                        </Link>

                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#6A6A6A] dark:text-neutral-400">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4" />
                            {trip.listing.city}, {trip.listing.country}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-4 w-4" />
                            {formatFullDate(trip.check_in)} – {formatFullDate(trip.check_out)} ({trip.nights}{" "}
                            nights)
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4" />
                            {trip.guests_total} guest{trip.guests_total > 1 ? "s" : ""}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4 dark:border-neutral-800">
                        <div className="text-sm">
                          <span className="text-[#6A6A6A] dark:text-neutral-400">
                            Total paid:{" "}
                          </span>
                          <span className="text-base font-bold tabular-nums text-[#222222] dark:text-white">
                            {formatCurrency(trip.total_price)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Link
                            href={`/listings/${trip.listing.id}`}
                            className="rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold transition hover:border-neutral-900 dark:border-neutral-700"
                          >
                            View stay
                          </Link>
                          {trip.status === "confirmed" && trip.check_out > today && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(trip)}
                              className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40"
                            >
                              Cancel reservation
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel reservation?"
        maxWidthClass="max-w-md"
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#6A6A6A] dark:text-neutral-300">
              Are you sure you want to cancel your stay at{" "}
              <strong className="text-[#222222] dark:text-white">
                {cancelTarget.listing.title}
              </strong>{" "}
              ({formatFullDate(cancelTarget.check_in)} –{" "}
              {formatFullDate(cancelTarget.check_out)})? Those dates will immediately reopen for other guests.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="flex-1 rounded-xl border border-neutral-300 py-2.5 text-sm font-semibold dark:border-neutral-700"
              >
                Keep trip
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {cancelling ? "Cancelling..." : "Confirm cancel"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
