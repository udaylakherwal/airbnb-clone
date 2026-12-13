"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { ListingCard } from "@/components/listings/ListingCard";
import { ListingGridSkeleton } from "@/components/listings/ListingGridSkeleton";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api } from "@/lib/api";
import type { ListingCard as ListingCardType } from "@/lib/types";

export default function WishlistPage() {
  const { user, loading: authLoading, openAuthModal, demoLogin } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<ListingCardType[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = useCallback(async () => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.wishlists.list();
      setItems(data);
    } catch {
      showToast("Could not load wishlists.", "error");
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (!authLoading) {
      void loadWishlist();
    }
  }, [authLoading, loadWishlist]);

  const handleToggleWishlist = async (listingId: number) => {
    try {
      const res = await api.wishlists.toggle(listingId);
      if (!res.is_wishlisted) {
        setItems((prev) => prev.filter((item) => item.id !== listingId));
        showToast("Removed from Wishlists", "info");
      }
    } catch {
      showToast("Could not update wishlist.", "error");
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill />

      <main className="mx-auto w-full max-w-[1760px] flex-1 px-4 pb-24 pt-10 sm:px-6 md:px-10 xl:px-20">
        <div className="mb-8 flex items-baseline justify-between">
          <h1 className="text-3xl font-bold tracking-tight text-[#222222] dark:text-white">
            Wishlists
          </h1>
          {user && (
            <span className="text-sm text-[#6A6A6A] dark:text-neutral-400">
              {items.length} saved stay{items.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {!authLoading && !user ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-neutral-200 bg-neutral-50 p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <Heart className="mx-auto h-10 w-10 text-[#FF385C]" />
            <h2 className="mt-4 text-xl font-bold">Log in to view your wishlists</h2>
            <p className="mt-2 text-sm text-[#6A6A6A] dark:text-neutral-400">
              Save your favorite homes and compare stays for your next getaway.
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
        ) : loading ? (
          <ListingGridSkeleton count={4} />
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-md rounded-3xl border border-neutral-200 p-10 text-center dark:border-neutral-800">
            <h2 className="text-lg font-semibold">Create your first wishlist</h2>
            <p className="mt-2 text-sm text-[#6A6A6A] dark:text-neutral-400">
              As you search, click the heart icon to save your favorite places and experiences here.
            </p>
            <Link
              href="/"
              className="btn-airbnb-gradient mt-6 inline-block rounded-xl px-6 py-3 text-sm font-semibold text-white"
            >
              Explore stays
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
