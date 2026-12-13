"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck2,
  DollarSign,
  Edit3,
  Eye,
  Home,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { Modal } from "@/components/ui/Modal";
import { SafeImage } from "@/components/ui/SafeImage";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import type { Booking, HostDashboardStats, ListingCard } from "@/lib/types";
import { cn, formatCurrency, formatFullDate } from "@/lib/utils";

type HostTab = "listings" | "bookings";

export default function HostDashboardPage() {
  const { user, loading: authLoading, openAuthModal, demoLogin, becomeHost } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState<HostDashboardStats | null>(null);
  const [listings, setListings] = useState<ListingCard[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<HostTab>("listings");
  const [deleteTarget, setDeleteTarget] = useState<ListingCard | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadHostData = useCallback(async () => {
    if (!user || !user.is_host) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [statsRes, listingsRes, bookingsRes] = await Promise.all([
        api.host.dashboard(),
        api.host.listings(),
        api.host.bookings(),
      ]);
      setStats(statsRes);
      setListings(listingsRes);
      setBookings(bookingsRes);
    } catch {
      showToast("Failed to load host dashboard.", "error");
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (!authLoading) {
      void loadHostData();
    }
  }, [authLoading, loadHostData]);

  const handleToggleActive = async (listing: ListingCard) => {
    try {
      const updated = await api.host.updateListing(listing.id, {
        is_active: !listing.is_active,
      });
      setListings((prev) =>
        prev.map((l) =>
          l.id === listing.id ? { ...l, is_active: updated.is_active } : l
        )
      );
      showToast(
        updated.is_active ? "Listing published" : "Listing paused",
        "info"
      );
    } catch {
      showToast("Could not update listing status.", "error");
    }
  };

  const handleDeleteListing = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.host.deleteListing(deleteTarget.id);
      setListings((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      showToast("Listing deleted", "info");
      setDeleteTarget(null);
      const updatedStats = await api.host.dashboard();
      setStats(updatedStats);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not delete listing.",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleBookingStatus = async (
    bookingId: number,
    status: "confirmed" | "cancelled" | "completed"
  ) => {
    try {
      const updated = await api.host.updateBookingStatus(bookingId, status);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? updated : b))
      );
      showToast(`Reservation marked ${status}`);
      const updatedStats = await api.host.dashboard();
      setStats(updatedStats);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not update reservation.",
        "error"
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill={false} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-10 sm:px-6">
        {!authLoading && !user ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-neutral-200 bg-neutral-50 p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <Home className="mx-auto h-10 w-10 text-[#FF385C]" />
            <h1 className="mt-4 text-2xl font-bold">Airbnb your home</h1>
            <p className="mt-2 text-sm text-[#6A6A6A] dark:text-neutral-400">
              Sign in as a Host (or try our Instant Demo Host account) to create properties, upload photos, and manage guest bookings.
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
                onClick={() => demoLogin("host")}
                className="rounded-xl border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-[#222222] hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
              >
                Instant Demo Host
              </button>
            </div>
          </div>
        ) : user && !user.is_host ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-neutral-200 bg-white p-10 text-center shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <Home className="mx-auto h-10 w-10 text-[#FF385C]" />
            <h1 className="mt-4 text-2xl font-bold">Ready to become a Host?</h1>
            <p className="mt-2 text-sm text-[#6A6A6A] dark:text-neutral-400">
              Enable Host Mode on your account ({user.email}) or switch to our seeded Demo Host to explore existing properties and bookings.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={becomeHost}
                className="btn-airbnb-gradient rounded-xl px-6 py-3 text-sm font-semibold text-white"
              >
                Enable Host Mode
              </button>
              <button
                type="button"
                onClick={() => demoLogin("host")}
                className="rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold dark:border-neutral-700"
              >
                Switch to Demo Host
              </button>
            </div>
          </div>
        ) : (
          user && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">
                    Host Dashboard
                  </h1>
                  <p className="mt-1 text-sm text-[#6A6A6A] dark:text-neutral-400">
                    Welcome back, {user.name} · Manage your stays and incoming reservations
                  </p>
                </div>

                <Link
                  href="/host/listings/new"
                  className="btn-airbnb-gradient inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  Create new listing
                </Link>
              </div>

              {/* KPI Stats */}
              {stats && (
                <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      <span>Listings</span>
                      <Home className="h-4 w-4 text-[#FF385C]" />
                    </div>
                    <div className="mt-2 text-2xl font-bold tabular-nums">
                      {stats.active_listings} / {stats.total_listings}
                    </div>
                    <div className="mt-1 text-xs text-neutral-500">Active properties</div>
                  </div>

                  <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      <span>Reservations</span>
                      <CalendarCheck2 className="h-4 w-4 text-[#FF385C]" />
                    </div>
                    <div className="mt-2 text-2xl font-bold tabular-nums">
                      {stats.total_bookings}
                    </div>
                    <div className="mt-1 text-xs text-neutral-500">
                      {stats.upcoming_bookings} upcoming
                    </div>
                  </div>

                  <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      <span>Est. Earnings</span>
                      <DollarSign className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="mt-2 text-2xl font-bold tabular-nums">
                      {formatCurrency(stats.total_revenue)}
                    </div>
                    <div className="mt-1 text-xs text-neutral-500">Confirmed stays</div>
                  </div>

                  <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      <span>Avg Rating</span>
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    </div>
                    <div className="mt-2 text-2xl font-bold tabular-nums">
                      {stats.avg_rating > 0 ? stats.avg_rating.toFixed(2) : "—"}
                    </div>
                    <div className="mt-1 text-xs text-neutral-500">Across your stays</div>
                  </div>
                </div>
              )}

              {/* Tabs */}
              <div className="mt-8 flex gap-2 border-b border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setActiveTab("listings")}
                  className={cn(
                    "border-b-2 px-4 py-3 text-sm font-semibold transition",
                    activeTab === "listings"
                      ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                      : "border-transparent text-[#6A6A6A] dark:text-neutral-400"
                  )}
                >
                  Your listings ({listings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("bookings")}
                  className={cn(
                    "border-b-2 px-4 py-3 text-sm font-semibold transition",
                    activeTab === "bookings"
                      ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                      : "border-transparent text-[#6A6A6A] dark:text-neutral-400"
                  )}
                >
                  Reservations ({bookings.length})
                </button>
              </div>

              {loading ? (
                <div className="mt-6 space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-28 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800"
                    />
                  ))}
                </div>
              ) : activeTab === "listings" ? (
                listings.length === 0 ? (
                  <div className="mt-8 rounded-3xl border border-neutral-200 p-10 text-center dark:border-neutral-800">
                    <h2 className="text-lg font-semibold">No listings published yet</h2>
                    <p className="mt-1 text-sm text-[#6A6A6A] dark:text-neutral-400">
                      Publish your first home, cabin, or apartment in minutes.
                    </p>
                    <Link
                      href="/host/listings/new"
                      className="btn-airbnb-gradient mt-5 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      Create your first listing
                    </Link>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    {listings.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900"
                      >
                        <div className="flex items-center gap-4">
                          <SafeImage
                            src={item.images[0]?.url || FALLBACK_LISTING_IMAGE}
                            alt={item.title}
                            className="h-20 w-28 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                                  item.is_active
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    : "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                                )}
                              >
                                {item.is_active ? "Listed" : "Paused"}
                              </span>
                              <span className="text-xs text-neutral-500">
                                {item.category}
                              </span>
                            </div>
                            <h3 className="mt-1 truncate text-base font-bold">
                              {item.title}
                            </h3>
                            <p className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                              {item.city}, {item.country} ·{" "}
                              <strong className="text-[#222222] dark:text-white">
                                {formatCurrency(item.price_per_night)}
                              </strong>
                              /night · ★{" "}
                              {item.review_count > 0
                                ? item.rating_avg.toFixed(2)
                                : "New"}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(item)}
                            className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold hover:border-neutral-900 dark:border-neutral-700"
                          >
                            {item.is_active ? "Pause" : "Activate"}
                          </button>
                          <Link
                            href={`/listings/${item.id}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold hover:border-neutral-900 dark:border-neutral-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                          <Link
                            href={`/host/listings/${item.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold hover:border-neutral-900 dark:border-neutral-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : bookings.length === 0 ? (
                <div className="mt-8 rounded-3xl border border-neutral-200 p-10 text-center dark:border-neutral-800">
                  <h2 className="text-lg font-semibold">No reservations yet</h2>
                  <p className="mt-1 text-sm text-[#6A6A6A] dark:text-neutral-400">
                    When guests reserve one of your stays, bookings will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {bookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-bold dark:bg-neutral-800">
                            #{booking.confirmation_code}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                              booking.status === "confirmed"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : booking.status === "cancelled"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                            )}
                          >
                            {booking.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold">{booking.listing.title}</h3>
                        <p className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                          Guest:{" "}
                          <strong className="text-[#222222] dark:text-neutral-200">
                            {booking.guest?.name || "Guest"}
                          </strong>{" "}
                          ({booking.guest?.email}) · {booking.guests_total} guests
                        </p>
                        <p className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                          {formatFullDate(booking.check_in)} –{" "}
                          {formatFullDate(booking.check_out)} ({booking.nights} nights) ·{" "}
                          <strong className="text-[#222222] dark:text-white">
                            {formatCurrency(booking.total_price)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {booking.status === "confirmed" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleBookingStatus(booking.id, "completed")
                              }
                              className="rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-semibold hover:border-neutral-900 dark:border-neutral-700"
                            >
                              Mark completed
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleBookingStatus(booking.id, "cancelled")
                              }
                              className="rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )
        )}
      </main>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete listing?"
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#6A6A6A] dark:text-neutral-300">
              Permanently delete{" "}
              <strong className="text-[#222222] dark:text-white">
                {deleteTarget.title}
              </strong>
              ? This removes the listing and its reservations.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-xl border border-neutral-300 py-2.5 text-sm font-semibold dark:border-neutral-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteListing}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete listing"}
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
