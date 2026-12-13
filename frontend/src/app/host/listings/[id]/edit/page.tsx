"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ListingForm } from "@/components/host/ListingForm";
import { useAuth } from "@/context/auth-context";
import { api, ApiError } from "@/lib/api";
import type { ListingDetail } from "@/lib/types";

export default function EditListingPage() {
  const params = useParams();
  const listingId = Number(params?.id);
  const { user, loading: authLoading } = useAuth();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!listingId || Number.isNaN(listingId)) {
      setError("Invalid listing ID.");
      setLoading(false);
      return;
    }
    api.listings
      .detail(listingId)
      .then(setListing)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Listing not found.");
      })
      .finally(() => setLoading(false));
  }, [listingId]);

  const isUnauthorized =
    !authLoading && listing && (!user || user.id !== listing.host_id);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill={false} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <Link
            href="/host"
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Back to host dashboard"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Edit listing</h1>
            {listing && (
              <p className="text-sm text-[#6A6A6A] dark:text-neutral-400">
                {listing.title}
              </p>
            )}
          </div>
        </div>

        {loading || authLoading ? (
          <div className="h-96 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            {error}
          </div>
        ) : isUnauthorized ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            You do not have permission to edit this listing. Only the listing owner can make edits.
          </div>
        ) : (
          listing && <ListingForm mode="edit" initialListing={listing} />
        )}
      </main>

      <Footer />
    </div>
  );
}
