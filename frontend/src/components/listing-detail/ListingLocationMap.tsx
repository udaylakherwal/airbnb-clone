"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";

interface ListingLocationMapProps {
  latitude: number;
  longitude: number;
  title: string;
}

export default function ListingLocationMap({
  latitude,
  longitude,
  title,
}: ListingLocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    L.circle([latitude, longitude], {
      color: "#FF385C",
      fillColor: "#FF385C",
      fillOpacity: 0.16,
      radius: 1600,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: "airbnb-home-pin",
      html: `<div style="width:38px;height:38px;border-radius:9999px;background:#FF385C;color:#ffffff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.28);border:3px solid #ffffff;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 10.5 12 3l9 7.5"></path>
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path>
        </svg>
      </div>`,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });

    L.marker([latitude, longitude], { icon: pinIcon })
      .addTo(map)
      .bindPopup(`<div style="padding:8px 12px;font-weight:600;font-size:13px;">${title}</div>`);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, title]);

  return (
    <div className="h-[360px] w-full overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
