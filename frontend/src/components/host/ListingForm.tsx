"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ImagePlus, MapPin, Plus, Trash2, Upload } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";
import { CATEGORIES, PROPERTY_TYPES, SAMPLE_UPLOAD_PRESETS } from "@/lib/constants";
import type { Amenity, ListingDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

const CITY_PRESETS = [
  { city: "Aspen", state: "Colorado", country: "United States", lat: 39.1911, lng: -106.8175 },
  { city: "Malibu", state: "California", country: "United States", lat: 34.0365, lng: -118.6784 },
  { city: "New York", state: "New York", country: "United States", lat: 40.7243, lng: -73.9986 },
  { city: "Paris", state: "Ile-de-France", country: "France", lat: 48.8575, lng: 2.3612 },
  { city: "Kyoto", state: "Kyoto", country: "Japan", lat: 35.0037, lng: 135.7785 },
  { city: "Santorini", state: "South Aegean", country: "Greece", lat: 36.4618, lng: 25.3753 },
];

interface FormImage {
  url: string;
  caption: string;
}

interface ListingFormProps {
  initialListing?: ListingDetail;
  mode: "create" | "edit";
}

export function ListingForm({ initialListing, mode }: ListingFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [amenitiesCatalog, setAmenitiesCatalog] = useState<Amenity[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(initialListing?.title || "");
  const [description, setDescription] = useState(initialListing?.description || "");
  const [propertyType, setPropertyType] = useState(
    initialListing?.property_type || "Entire home"
  );
  const [category, setCategory] = useState(initialListing?.category || "Design");
  const [address, setAddress] = useState(initialListing?.address || "");
  const [city, setCity] = useState(initialListing?.city || "");
  const [stateName, setStateName] = useState(initialListing?.state || "");
  const [country, setCountry] = useState(initialListing?.country || "");
  const [latitude, setLatitude] = useState(
    initialListing ? String(initialListing.latitude) : "39.1911"
  );
  const [longitude, setLongitude] = useState(
    initialListing ? String(initialListing.longitude) : "-106.8175"
  );
  const [pricePerNight, setPricePerNight] = useState(
    initialListing ? String(initialListing.price_per_night) : "240"
  );
  const [cleaningFee, setCleaningFee] = useState(
    initialListing ? String(initialListing.cleaning_fee) : "45"
  );
  const [maxGuests, setMaxGuests] = useState(
    initialListing ? String(initialListing.max_guests) : "4"
  );
  const [bedrooms, setBedrooms] = useState(
    initialListing ? String(initialListing.bedrooms) : "2"
  );
  const [beds, setBeds] = useState(initialListing ? String(initialListing.beds) : "2");
  const [bathrooms, setBathrooms] = useState(
    initialListing ? String(initialListing.bathrooms) : "1.5"
  );
  const [checkInTime, setCheckInTime] = useState(
    initialListing?.check_in_time || "15:00"
  );
  const [checkOutTime, setCheckOutTime] = useState(
    initialListing?.check_out_time || "11:00"
  );
  const [houseRules, setHouseRules] = useState(initialListing?.house_rules || "");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    initialListing?.amenities.map((a) => a.slug) || ["wifi", "kitchen", "self_checkin"]
  );
  const [images, setImages] = useState<FormImage[]>(
    initialListing?.images.map((img) => ({
      url: img.url,
      caption: img.caption || "",
    })) || [{ url: "/images/listings/interior-living.jpg", caption: "Main living area" }]
  );

  useEffect(() => {
    api.listings
      .amenities()
      .then(setAmenitiesCatalog)
      .catch(() => {});
  }, []);

  const toggleAmenity = (slug: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, { url: trimmed, caption: "" }]);
    setNewImageUrl("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const res = await api.uploads.image(file);
        setImages((prev) => [...prev, { url: res.url, caption: file.name }]);
      }
      showToast("Photo uploaded successfully");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Image upload failed.",
        "error"
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const makeCoverPhoto = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(index, 1);
      return [picked, ...copy];
    });
  };

  const removePhoto = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const applyCityPreset = (preset: (typeof CITY_PRESETS)[number]) => {
    setCity(preset.city);
    setStateName(preset.state);
    setCountry(preset.country);
    setLatitude(String(preset.lat));
    setLongitude(String(preset.lng));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (images.length === 0) {
      setError("Please include at least one listing photo.");
      return;
    }

    setSubmitting(true);
    const payload = {
      title,
      description,
      property_type: propertyType,
      category,
      address,
      city,
      state: stateName || null,
      country,
      latitude: Number(latitude),
      longitude: Number(longitude),
      price_per_night: Number(pricePerNight),
      cleaning_fee: Number(cleaningFee),
      max_guests: Number(maxGuests),
      bedrooms: Number(bedrooms),
      beds: Number(beds),
      bathrooms: Number(bathrooms),
      house_rules: houseRules || null,
      check_in_time: checkInTime,
      check_out_time: checkOutTime,
      amenity_slugs: selectedAmenities,
      images: images.map((img) => ({
        url: img.url,
        caption: img.caption || null,
      })),
    };

    try {
      if (mode === "create") {
        await api.host.createListing(payload);
        showToast("Listing published! It is now live on Explore.");
      } else if (initialListing) {
        await api.host.updateListing(initialListing.id, payload);
        showToast("Listing updated!");
      }
      router.push("/host");
      router.refresh();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not save listing.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* 1. Basics */}
      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-lg font-bold">1. Basic details</h2>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Listing title
          </label>
          <input
            type="text"
            required
            minLength={5}
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Sunlit Cedar Cabin with Mountain Views"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Property type
            </label>
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            >
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Explore category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            >
              {CATEGORIES.filter((c) => c.id !== "All").map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Description (min 20 characters)
          </label>
          <textarea
            required
            minLength={20}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the architecture, neighborhood vibe, and special touches guests will love..."
            className="w-full rounded-xl border border-neutral-300 bg-white p-3.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
          />
        </div>
      </section>

      {/* 2. Location */}
      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">2. Location</h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-neutral-500">Quick fill:</span>
            {CITY_PRESETS.map((preset) => (
              <button
                key={preset.city}
                type="button"
                onClick={() => applyCityPreset(preset)}
                className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-2.5 py-1 text-xs font-medium hover:border-neutral-900 dark:border-neutral-700"
              >
                <MapPin className="h-3 w-3 text-[#FF385C]" />
                {preset.city}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Street address / Neighborhood
          </label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="123 Alpine Ridge Road"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              City
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Aspen"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              State / Region
            </label>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="Colorado"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Country
            </label>
            <input
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="United States"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Latitude
            </label>
            <input
              type="number"
              step="any"
              required
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Longitude
            </label>
            <input
              type="number"
              step="any"
              required
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
        </div>
      </section>

      {/* 3. Pricing & Capacity */}
      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-lg font-bold">3. Pricing & capacity</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Price / night ($)
            </label>
            <input
              type="number"
              min={10}
              required
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Cleaning fee ($)
            </label>
            <input
              type="number"
              min={0}
              required
              value={cleaningFee}
              onChange={(e) => setCleaningFee(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Max guests
            </label>
            <input
              type="number"
              min={1}
              max={32}
              required
              value={maxGuests}
              onChange={(e) => setMaxGuests(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Bedrooms
            </label>
            <input
              type="number"
              min={0}
              max={20}
              required
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Beds
            </label>
            <input
              type="number"
              min={1}
              max={32}
              required
              value={beds}
              onChange={(e) => setBeds(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Bathrooms
            </label>
            <input
              type="number"
              min={0.5}
              max={20}
              step={0.5}
              required
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
        </div>
      </section>

      {/* 4. Photos (URL + File Upload) */}
      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">4. Property photos</h2>
            <p className="text-xs text-[#6A6A6A] dark:text-neutral-400">
              Upload local images, paste external URLs, or pick curated sample photography.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-900 px-4 py-2 text-xs font-semibold transition hover:bg-neutral-100 dark:border-neutral-600 dark:hover:bg-neutral-800">
            <Upload className="h-4 w-4" />
            <span>{uploading ? "Uploading..." : "Upload image file"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <ImagePlus className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="Paste image URL (https://... or /images/...)"
              className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="inline-flex items-center gap-1 rounded-xl bg-[#222222] px-4 py-2.5 text-sm font-semibold text-white dark:bg-neutral-700"
          >
            <Plus className="h-4 w-4" />
            Add URL
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-neutral-500">Quick sample photos:</span>
          {SAMPLE_UPLOAD_PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() =>
                setImages((prev) => [
                  ...prev,
                  { url: preset.url, caption: preset.label },
                ])
              }
              className="rounded-full border border-neutral-200 px-2.5 py-1 text-xs font-medium hover:border-neutral-900 dark:border-neutral-700"
            >
              + {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800"
            >
              <div className="relative aspect-[4/3] bg-neutral-100 dark:bg-neutral-800">
                <SafeImage
                  src={img.url}
                  alt={img.caption || `Photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#222222] shadow">
                    Cover photo
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5">
                {idx > 0 ? (
                  <button
                    type="button"
                    onClick={() => makeCoverPhoto(idx)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 hover:underline dark:text-neutral-300"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                    Make cover
                  </button>
                ) : (
                  <span className="text-xs text-neutral-400">Primary card photo</span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  aria-label="Remove photo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Amenities & House Rules */}
      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-lg font-bold">5. Amenities & house rules</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {amenitiesCatalog.map((amenity) => {
            const active = selectedAmenities.includes(amenity.slug);
            return (
              <button
                key={amenity.slug}
                type="button"
                onClick={() => toggleAmenity(amenity.slug)}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition",
                  active
                    ? "border-[#222222] bg-[#222222] text-white dark:border-white dark:bg-white dark:text-[#222222]"
                    : "border-neutral-200 hover:border-neutral-900 dark:border-neutral-800"
                )}
              >
                {amenity.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Check-in time
            </label>
            <input
              type="text"
              value={checkInTime}
              onChange={(e) => setCheckInTime(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Check-out time
            </label>
            <input
              type="text"
              value={checkOutTime}
              onChange={(e) => setCheckOutTime(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            House rules (optional)
          </label>
          <textarea
            rows={2}
            value={houseRules}
            onChange={(e) => setHouseRules(e.target.value)}
            placeholder="Quiet hours after 10 PM, no smoking indoors..."
            className="w-full rounded-xl border border-neutral-300 bg-white p-3 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
          />
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/host")}
          className="rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold dark:border-neutral-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="btn-airbnb-gradient rounded-xl px-8 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : mode === "create"
            ? "Publish listing"
            : "Save changes"}
        </button>
      </div>
    </form>
  );
}
