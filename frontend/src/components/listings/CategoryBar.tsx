"use client";

import React, { useRef } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Flame,
  Home,
  Mountain,
  Palmtree,
  Sailboat,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Tent,
  Trees,
  Waves,
} from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  Waves,
  Trees,
  Mountain,
  Compass,
  Sailboat,
  Palmtree,
  Home,
  Building2,
  Tent,
  Snowflake,
  Crown,
  Flame,
};

interface CategoryBarProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  showTotalBeforeTaxes: boolean;
  onToggleTotalBeforeTaxes: () => void;
}

export function CategoryBar({
  selectedCategory,
  onSelectCategory,
  activeFilterCount,
  onOpenFilters,
  showTotalBeforeTaxes,
  onToggleTotalBeforeTaxes,
}: CategoryBarProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div className="sticky top-20 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-[#121212]/95">
      <div className="mx-auto flex max-w-[1760px] items-center gap-3 px-4 py-3 sm:px-6 md:px-10 xl:px-20">
        {/* Scrollable Category Strip */}
        <div className="relative flex min-w-0 flex-1 items-center">
          <button
            type="button"
            onClick={() => scrollBy(-280)}
            aria-label="Scroll categories left"
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-neutral-300 bg-white shadow-sm transition hover:scale-105 md:flex dark:border-neutral-700 dark:bg-neutral-900"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            ref={scrollRef}
            className="no-scrollbar flex flex-1 items-center gap-7 overflow-x-auto px-1 md:px-3"
          >
            {CATEGORIES.map((cat) => {
              const Icon = ICON_MAP[cat.icon] || Sparkles;
              const isActive =
                (selectedCategory || "All").toLowerCase() === cat.id.toLowerCase();

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={cn(
                    "group flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2 pt-1 transition",
                    isActive
                      ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                      : "border-transparent text-[#6A6A6A] hover:border-neutral-300 hover:text-[#222222] dark:text-neutral-400 dark:hover:text-white"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-6 w-6 transition-transform group-hover:scale-105",
                      isActive ? "stroke-[2]" : "stroke-[1.6]"
                    )}
                  />
                  <span className="whitespace-nowrap text-xs font-medium">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollBy(280)}
            aria-label="Scroll categories right"
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-neutral-300 bg-white shadow-sm transition hover:scale-105 md:flex dark:border-neutral-700 dark:bg-neutral-900"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Filters Button */}
        <button
          type="button"
          onClick={onOpenFilters}
          className={cn(
            "relative flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition",
            activeFilterCount > 0
              ? "border-[#222222] bg-neutral-50 text-[#222222] dark:border-white dark:bg-neutral-800 dark:text-white"
              : "border-neutral-300 bg-white text-[#222222] hover:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF385C] text-[11px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Display Total Before Taxes Toggle */}
        <button
          type="button"
          onClick={onToggleTotalBeforeTaxes}
          role="switch"
          aria-checked={showTotalBeforeTaxes}
          className="hidden shrink-0 items-center gap-3 rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#222222] transition hover:border-neutral-900 lg:flex dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
        >
          <span>Display total before taxes</span>
          <span
            className={cn(
              "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
              showTotalBeforeTaxes
                ? "bg-[#222222] dark:bg-[#FF385C]"
                : "bg-neutral-400 dark:bg-neutral-600"
            )}
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                showTotalBeforeTaxes ? "translate-x-4" : "translate-x-0.5"
              )}
            />
          </span>
        </button>
      </div>
    </div>
  );
}
