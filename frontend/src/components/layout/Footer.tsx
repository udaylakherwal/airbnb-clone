import React from "react";
import Link from "next/link";
import { Globe } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-[#F7F7F7] pb-20 pt-10 text-sm text-[#222222] md:pb-10 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
      <div className="mx-auto max-w-[1760px] px-4 sm:px-6 md:px-10 xl:px-20">
        <div className="grid grid-cols-1 gap-8 pb-8 sm:grid-cols-3">
          <div className="space-y-3">
            <h3 className="font-semibold text-[#222222] dark:text-white">Support</h3>
            <ul className="space-y-2 text-[#6A6A6A] dark:text-neutral-400">
              <li>
                <Link href="/" className="hover:underline">
                  Explore featured stays
                </Link>
              </li>
              <li>
                <Link href="/trips" className="hover:underline">
                  Cancellation & trips
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:underline">
                  Identity verification (Coming Soon)
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-[#222222] dark:text-white">Hosting</h3>
            <ul className="space-y-2 text-[#6A6A6A] dark:text-neutral-400">
              <li>
                <Link href="/host" className="hover:underline">
                  Airbnb your home
                </Link>
              </li>
              <li>
                <Link href="/host/listings/new" className="hover:underline">
                  Create a new listing
                </Link>
              </li>
              <li>
                <Link href="/host" className="hover:underline">
                  Manage reservations
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-[#222222] dark:text-white">Airbnb Marketplace</h3>
            <ul className="space-y-2 text-[#6A6A6A] dark:text-neutral-400">
              <li>
                <Link href="/wishlist" className="hover:underline">
                  Saved wishlists
                </Link>
              </li>
              <li>
                <span>Curated global destinations</span>
              </li>
              <li>
                <span>FastAPI + SQLite + Next.js Stack</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-neutral-200 pt-6 text-xs text-[#6A6A6A] sm:flex-row sm:items-center dark:border-neutral-800 dark:text-neutral-400">
          <div className="flex flex-wrap items-center gap-3">
            <span>© {new Date().getFullYear()} Airbnb Clone · Fullstack Assignment</span>
            <span>·</span>
            <span>Mocked Checkout & Demo Environment</span>
          </div>
          <div className="flex items-center gap-4 font-semibold text-[#222222] dark:text-neutral-200">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-4 w-4" />
              English (US)
            </span>
            <span>$ USD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
