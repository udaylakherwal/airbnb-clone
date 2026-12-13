"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { ListingImage } from "@/lib/types";
import { SafeImage } from "@/components/ui/SafeImage";

interface PhotoGalleryModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  images: ListingImage[];
}

export function PhotoGalleryModal({
  open,
  onClose,
  title,
  images,
}: PhotoGalleryModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-white dark:bg-[#121212]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white/95 px-6 py-4 backdrop-blur-md dark:border-neutral-800 dark:bg-[#121212]/95">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-[#222222] hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
        >
          <X className="h-4 w-4" />
          Close gallery
        </button>
        <span className="hidden text-sm font-medium text-[#6A6A6A] sm:inline">
          {title} ({images.length} photos)
        </span>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        {images.map((img, idx) => (
          <figure key={img.id || idx} className="space-y-2">
            <SafeImage
              src={img.url}
              alt={img.caption || `${title} photo ${idx + 1}`}
              className="w-full rounded-2xl object-cover shadow-sm"
            />
            {img.caption && (
              <figcaption className="text-sm text-[#6A6A6A] dark:text-neutral-400">
                {img.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  );
}
