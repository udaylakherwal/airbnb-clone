"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Heart, Star } from "lucide-react";
import type { ListingCard as ListingCardType } from "@/lib/types";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import { SafeImage } from "@/components/ui/SafeImage";
import { cn, formatCurrency } from "@/lib/utils";

interface ListingCardProps {
  listing: ListingCardType;
  nightsCount?: number;
  showTotalBeforeTaxes?: boolean;
  onToggleWishlist: (listingId: number) => void;
  onHoverChange?: (listingId: number | null) => void;
}

export function ListingCard({
  listing,
  nightsCount = 5,
  showTotalBeforeTaxes = false,
  onToggleWishlist,
  onHoverChange,
}: ListingCardProps) {
  const [imageIndex, setImageIndex] = useState(0);
  const images =
    listing.images.length > 0
      ? listing.images
      : [{ id: 0, url: FALLBACK_LISTING_IMAGE, caption: listing.title, display_order: 0 }];

  const safeIndex = Math.min(imageIndex, images.length - 1);
  const currentImage = images[safeIndex];

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleHeart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWishlist(listing.id);
  };

  const totalBeforeTaxes = listing.price_per_night * nightsCount + listing.cleaning_fee;
  const badgeLabel =
    listing.rating_avg >= 4.85
      ? "Guest favorite"
      : listing.is_superhost
      ? "Superhost"
      : null;

  return (
    <article
      className="group flex flex-col"
      onMouseEnter={() => onHoverChange?.(listing.id)}
      onMouseLeave={() => onHoverChange?.(null)}
    >
      <Link href={`/listings/${listing.id}`} className="block">
        {/* Square Carousel Image Frame */}
        <div className="relative aspect-[20/19] w-full overflow-hidden rounded-xl bg-neutral-200 dark:bg-neutral-800">
          <SafeImage
            src={currentImage.url}
            alt={listing.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />

          {/* Top-left Airbnb badge */}
          {badgeLabel && (
            <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#222222] shadow-sm backdrop-blur-sm">
              {badgeLabel}
            </span>
          )}

          {/* Top-right Wishlist Heart */}
          <button
            type="button"
            onClick={handleHeart}
            aria-label={
              listing.is_wishlisted ? "Remove from wishlist" : "Save to wishlist"
            }
            className="absolute right-3 top-3 z-10 rounded-full p-1 transition-transform hover:scale-110 active:scale-95"
          >
            <Heart
              className={cn(
                "h-6 w-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-colors",
                listing.is_wishlisted
                  ? "fill-[#FF385C] stroke-white stroke-[1.75]"
                  : "fill-black/45 stroke-white stroke-[2]"
              )}
            />
          </button>

          {/* Carousel Prev/Next arrows (visible on hover) */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous photo"
                className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] opacity-0 shadow-md transition hover:scale-105 hover:bg-white group-hover:opacity-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next photo"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] opacity-0 shadow-md transition hover:scale-105 hover:bg-white group-hover:opacity-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              {/* Dot indicators */}
              <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
                {images.slice(0, 5).map((img, idx) => (
                  <span
                    key={img.id || idx}
                    className={cn(
                      "rounded-full bg-white transition-all",
                      idx === safeIndex ? "h-1.5 w-1.5 opacity-100" : "h-1 w-1 opacity-65"
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Listing Meta */}
        <div className="mt-3 space-y-0.5 text-[15px]">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-semibold text-[#222222] dark:text-neutral-100">
              {listing.city}, {listing.country}
            </h3>
            <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-[#222222] dark:text-neutral-200">
              <Star className="h-3.5 w-3.5 fill-current" />
              <span className="tabular-nums">
                {listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}
              </span>
            </span>
          </div>

          <p className="truncate text-sm text-[#6A6A6A] dark:text-neutral-400">
            {listing.title}
          </p>
          <p className="truncate text-sm text-[#6A6A6A] dark:text-neutral-400">
            {listing.property_type} · {listing.bedrooms} bed
            {listing.bedrooms === 1 ? "" : "s"} · {listing.max_guests} guests
          </p>

          <div className="pt-1 text-[15px] text-[#222222] dark:text-neutral-100">
            {showTotalBeforeTaxes ? (
              <span className="underline decoration-neutral-400 underline-offset-2">
                <span className="font-semibold tabular-nums">
                  {formatCurrency(totalBeforeTaxes)}
                </span>{" "}
                <span className="text-sm text-[#6A6A6A] dark:text-neutral-400">
                  total before taxes ({nightsCount} nights)
                </span>
              </span>
            ) : (
              <>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(listing.price_per_night)}
                </span>{" "}
                <span className="font-normal text-[#222222] dark:text-neutral-300">
                  night
                </span>
              </>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
