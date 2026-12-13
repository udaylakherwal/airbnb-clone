"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import type { ListingCard } from "@/lib/types";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";

interface ExploreMapProps {
  listings: ListingCard[];
  hoveredListingId: number | null;
}

export default function ExploreMap({ listings, hoveredListingId }: ExploreMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [34.0, -20.0],
      zoom: 2,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;
    const markersMap = markersRef.current;

    return () => {
      map.remove();
      mapRef.current = null;
      markersMap.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (listings.length === 0) return;

    const bounds = L.latLngBounds([]);

    listings.forEach((listing) => {
      const isHovered = listing.id === hoveredListingId;
      const icon = L.divIcon({
        className: "airbnb-price-pin-wrapper",
        html: `<div style="
          display:inline-flex;
          align-items:center;
          justify-content:center;
          padding:5px 10px;
          border-radius:9999px;
          font-weight:700;
          font-size:13px;
          white-space:nowrap;
          box-shadow:0 3px 10px rgba(0,0,0,0.22);
          border:1px solid ${isHovered ? "#222222" : "rgba(0,0,0,0.08)"};
          background:${isHovered ? "#222222" : "#ffffff"};
          color:${isHovered ? "#ffffff" : "#222222"};
          transform:${isHovered ? "scale(1.1)" : "scale(1)"};
          transition:all 150ms ease;
        ">$${listing.price_per_night}</div>`,
        iconSize: [64, 30],
        iconAnchor: [32, 15],
      });

      const cover = listing.images[0]?.url || FALLBACK_LISTING_IMAGE;
      const safeTitle = listing.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const popupHtml = `
        <a href="/listings/${listing.id}" style="display:block;text-decoration:none;color:inherit;">
          <img src="${cover}" alt="${safeTitle}" style="width:100%;height:145px;object-fit:cover;display:block;" />
          <div style="padding:10px 12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:13px;">
              <span>${listing.city}, ${listing.country}</span>
              <span>★ ${listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}</span>
            </div>
            <div style="font-size:12px;opacity:0.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">
              ${safeTitle}
            </div>
            <div style="font-size:13px;margin-top:6px;">
              <strong>$${listing.price_per_night}</strong> night
            </div>
          </div>
        </a>
      `;

      const marker = L.marker([listing.latitude, listing.longitude], {
        icon,
        zIndexOffset: isHovered ? 1000 : 0,
      })
        .addTo(map)
        .bindPopup(popupHtml, { closeButton: false });

      markersRef.current.set(listing.id, marker);
      bounds.extend([listing.latitude, listing.longitude]);
    });

    if (listings.length === 1) {
      map.setView([listings[0].latitude, listings[0].longitude], 11, { animate: true });
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 12 });
    }
  }, [listings, hoveredListingId]);

  return (
    <div className="airbnb-map-container relative h-full w-full overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
