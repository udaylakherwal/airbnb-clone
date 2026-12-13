import React from "react";

export function ListingGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="animate-pulse space-y-3">
          <div className="aspect-[20/19] w-full rounded-xl bg-neutral-200 dark:bg-neutral-800" />
          <div className="space-y-2">
            <div className="flex justify-between">
              <div className="h-4 w-2/3 rounded bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-4 w-10 rounded bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="h-3.5 w-4/5 rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-3.5 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-4 w-1/3 rounded bg-neutral-200 dark:bg-neutral-800" />
          </div>
        </div>
      ))}
    </div>
  );
}
