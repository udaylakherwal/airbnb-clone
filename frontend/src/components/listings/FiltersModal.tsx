"use client";

import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import type { Amenity, SearchFilters } from "@/lib/types";
import { PROPERTY_TYPES } from "@/lib/constants";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

interface FiltersModalProps {
  open: boolean;
  onClose: () => void;
  filters: SearchFilters;
  amenitiesCatalog: Amenity[];
  onApply: (next: Partial<SearchFilters>) => void;
  onClearAll: () => void;
}

export function FiltersModal({
  open,
  onClose,
  filters,
  amenitiesCatalog,
  onApply,
  onClearAll,
}: FiltersModalProps) {
  const [minPrice, setMinPrice] = useState<string>(
    filters.min_price !== undefined ? String(filters.min_price) : ""
  );
  const [maxPrice, setMaxPrice] = useState<string>(
    filters.max_price !== undefined ? String(filters.max_price) : ""
  );
  const [selectedTypes, setSelectedTypes] = useState<string[]>(
    filters.property_type ? filters.property_type.split(",") : []
  );
  const [bedrooms, setBedrooms] = useState<number>(filters.bedrooms || 0);
  const [beds, setBeds] = useState<number>(filters.beds || 0);
  const [bathrooms, setBathrooms] = useState<number>(filters.bathrooms || 0);
  const [minRating, setMinRating] = useState<number>(filters.min_rating || 0);
  const [superhost, setSuperhost] = useState<boolean>(Boolean(filters.superhost));
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    filters.amenities || []
  );
  const [sort, setSort] = useState<string>(filters.sort || "recommended");

  useEffect(() => {
    if (!open) return;
    setMinPrice(filters.min_price !== undefined ? String(filters.min_price) : "");
    setMaxPrice(filters.max_price !== undefined ? String(filters.max_price) : "");
    setSelectedTypes(filters.property_type ? filters.property_type.split(",") : []);
    setBedrooms(filters.bedrooms || 0);
    setBeds(filters.beds || 0);
    setBathrooms(filters.bathrooms || 0);
    setMinRating(filters.min_rating || 0);
    setSuperhost(Boolean(filters.superhost));
    setSelectedAmenities(filters.amenities || []);
    setSort(filters.sort || "recommended");
  }, [open, filters]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleApply = () => {
    onApply({
      min_price: minPrice ? Number(minPrice) : undefined,
      max_price: maxPrice ? Number(maxPrice) : undefined,
      property_type: selectedTypes.length > 0 ? selectedTypes.join(",") : undefined,
      bedrooms: bedrooms > 0 ? bedrooms : undefined,
      beds: beds > 0 ? beds : undefined,
      bathrooms: bathrooms > 0 ? bathrooms : undefined,
      min_rating: minRating > 0 ? minRating : undefined,
      superhost: superhost || undefined,
      amenities: selectedAmenities.length > 0 ? selectedAmenities : undefined,
      sort,
      page: 1,
    });
    onClose();
  };

  const handleClear = () => {
    setMinPrice("");
    setMaxPrice("");
    setSelectedTypes([]);
    setBedrooms(0);
    setBeds(0);
    setBathrooms(0);
    setMinRating(0);
    setSuperhost(false);
    setSelectedAmenities([]);
    setSort("recommended");
    onClearAll();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Filters"
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleClear}
            className="text-sm font-semibold text-[#222222] underline hover:opacity-80 dark:text-neutral-200"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="rounded-xl bg-[#222222] px-6 py-3 text-sm font-semibold text-white transition hover:bg-black dark:bg-[#FF385C] dark:hover:bg-[#E00B41]"
          >
            Show stays
          </button>
        </div>
      }
    >
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {/* Price Range */}
        <section className="pb-6">
          <h3 className="text-lg font-semibold text-[#222222] dark:text-white">
            Price range
          </h3>
          <p className="mt-1 text-sm text-[#6A6A6A] dark:text-neutral-400">
            Nightly prices before fees and taxes
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-neutral-300 px-3.5 py-2 dark:border-neutral-700">
              <label className="block text-[11px] font-medium text-neutral-500">
                Minimum
              </label>
              <div className="flex items-center gap-1">
                <span className="text-sm font-medium">$</span>
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="100"
                  className="w-full bg-transparent text-sm font-semibold outline-none"
                />
              </div>
            </div>
            <div className="rounded-xl border border-neutral-300 px-3.5 py-2 dark:border-neutral-700">
              <label className="block text-[11px] font-medium text-neutral-500">
                Maximum
              </label>
              <div className="flex items-center gap-1">
                <span className="text-sm font-medium">$</span>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="900+"
                  className="w-full bg-transparent text-sm font-semibold outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Property Type */}
        <section className="py-6">
          <h3 className="text-lg font-semibold text-[#222222] dark:text-white">
            Property type
          </h3>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {PROPERTY_TYPES.map((type) => {
              const active = selectedTypes.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleItem(selectedTypes, type, setSelectedTypes)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-medium transition",
                    active
                      ? "border-[#222222] bg-[#222222] text-white dark:border-white dark:bg-white dark:text-[#222222]"
                      : "border-neutral-300 bg-white text-[#222222] hover:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                  )}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </section>

        {/* Rooms & Beds */}
        <section className="space-y-4 py-6">
          <h3 className="text-lg font-semibold text-[#222222] dark:text-white">
            Rooms and beds
          </h3>
          {[
            { label: "Bedrooms", value: bedrooms, setter: setBedrooms },
            { label: "Beds", value: beds, setter: setBeds },
            { label: "Bathrooms", value: bathrooms, setter: setBathrooms },
          ].map((row) => (
            <div key={row.label} className="space-y-2">
              <div className="text-sm font-medium text-[#222222] dark:text-neutral-200">
                {row.label}
              </div>
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => row.setter(num)}
                    className={cn(
                      "min-w-[54px] rounded-full border px-4 py-1.5 text-sm font-medium transition",
                      row.value === num
                        ? "border-[#222222] bg-[#222222] text-white dark:border-white dark:bg-white dark:text-[#222222]"
                        : "border-neutral-300 text-[#222222] hover:border-neutral-900 dark:border-neutral-700 dark:text-neutral-200"
                    )}
                  >
                    {num === 0 ? "Any" : num === 5 ? "5+" : num}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* Top-tier Stays & Rating */}
        <section className="space-y-4 py-6">
          <h3 className="text-lg font-semibold text-[#222222] dark:text-white">
            Top-tier stays & rating
          </h3>
          <div className="flex flex-wrap items-center gap-2.5">
            {[
              { label: "Any rating", val: 0 },
              { label: "4.0+", val: 4.0 },
              { label: "4.5+", val: 4.5 },
              { label: "4.8+", val: 4.8 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setMinRating(opt.val)}
                className={cn(
                  "flex items-center gap-1 rounded-full border px-4 py-1.5 text-sm font-medium transition",
                  minRating === opt.val
                    ? "border-[#222222] bg-[#222222] text-white dark:border-white dark:bg-white dark:text-[#222222]"
                    : "border-neutral-300 text-[#222222] hover:border-neutral-900 dark:border-neutral-700 dark:text-neutral-200"
                )}
              >
                {opt.val > 0 && <Star className="h-3.5 w-3.5 fill-current" />}
                {opt.label}
              </button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
            <div>
              <div className="text-sm font-semibold text-[#222222] dark:text-white">
                Superhost only
              </div>
              <div className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                Stay with recognized hosts known for top hospitality
              </div>
            </div>
            <input
              type="checkbox"
              checked={superhost}
              onChange={(e) => setSuperhost(e.target.checked)}
              className="h-5 w-5 rounded accent-[#FF385C]"
            />
          </label>
        </section>

        {/* Amenities */}
        <section className="py-6">
          <h3 className="text-lg font-semibold text-[#222222] dark:text-white">
            Amenities
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {amenitiesCatalog.map((amenity) => {
              const checked = selectedAmenities.includes(amenity.slug);
              return (
                <label
                  key={amenity.slug}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition",
                    checked
                      ? "border-neutral-900 bg-neutral-50 dark:border-white dark:bg-neutral-800"
                      : "border-neutral-200 hover:border-neutral-400 dark:border-neutral-800"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      toggleItem(
                        selectedAmenities,
                        amenity.slug,
                        setSelectedAmenities
                      )
                    }
                    className="h-4 w-4 rounded accent-[#FF385C]"
                  />
                  <span className="font-medium text-[#222222] dark:text-neutral-200">
                    {amenity.name}
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Sort Order */}
        <section className="pt-6">
          <h3 className="text-lg font-semibold text-[#222222] dark:text-white">
            Sort stays by
          </h3>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="mt-3 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#222222] outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
          >
            <option value="recommended">Recommended (Superhosts & Top Rated)</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Highest Rated</option>
            <option value="newest">Newest Listings</option>
          </select>
        </section>
      </div>
    </Modal>
  );
}
