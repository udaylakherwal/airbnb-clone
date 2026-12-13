import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListingCard } from "@/components/listings/ListingCard";
import type { ListingCard as ListingCardType } from "@/lib/types";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

const sampleListing: ListingCardType = {
  id: 1,
  host_id: 1,
  title: "Timberline A-Frame Cabin",
  property_type: "Cabin",
  category: "Cabins",
  city: "Aspen",
  state: "Colorado",
  country: "United States",
  latitude: 39.1911,
  longitude: -106.8175,
  price_per_night: 385,
  cleaning_fee: 75,
  max_guests: 6,
  bedrooms: 3,
  beds: 4,
  bathrooms: 2.5,
  rating_avg: 4.95,
  review_count: 12,
  is_active: true,
  is_superhost: true,
  is_wishlisted: false,
  images: [
    { id: 1, url: "/images/listings/aspen-cabin.jpg", caption: "Cabin", display_order: 0 },
  ],
};

describe("ListingCard", () => {
  it("renders listing metadata, rating, and triggers wishlist toggle", () => {
    const onToggleWishlist = vi.fn();
    render(
      <ListingCard
        listing={sampleListing}
        onToggleWishlist={onToggleWishlist}
      />
    );

    expect(screen.getByText("Aspen, United States")).toBeInTheDocument();
    expect(screen.getByText("Timberline A-Frame Cabin")).toBeInTheDocument();
    expect(screen.getByText("4.95")).toBeInTheDocument();
    expect(screen.getByText("$385")).toBeInTheDocument();

    const heartBtn = screen.getByRole("button", { name: "Save to wishlist" });
    fireEvent.click(heartBtn);
    expect(onToggleWishlist).toHaveBeenCalledWith(1);
  });
});
