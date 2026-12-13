"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, getTodayIso, parseIsoDate, toIsoDate } from "@/lib/utils";

interface AvailabilityCalendarProps {
  blockedDates: string[];
  checkIn: string;
  checkOut: string;
  onSelectRange: (checkIn: string, checkOut: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function AvailabilityCalendar({
  blockedDates,
  checkIn,
  checkOut,
  onSelectRange,
}: AvailabilityCalendarProps) {
  const todayIso = getTodayIso();
  const [baseMonth, setBaseMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [rangeError, setRangeError] = useState<string | null>(null);

  const blockedSet = useMemo(() => new Set(blockedDates), [blockedDates]);

  const monthsToShow = useMemo(() => {
    const first = new Date(baseMonth.getFullYear(), baseMonth.getMonth(), 1);
    const second = new Date(baseMonth.getFullYear(), baseMonth.getMonth() + 1, 1);
    return [first, second];
  }, [baseMonth]);

  const rangeHasBlockedNight = (startIso: string, endIso: string): boolean => {
    const cursor = parseIsoDate(startIso);
    const end = parseIsoDate(endIso);
    while (cursor < end) {
      if (blockedSet.has(toIsoDate(cursor))) {
        return true;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return false;
  };

  const handleDayClick = (iso: string, isBlocked: boolean, isPast: boolean) => {
    if (isPast) return;
    setRangeError(null);

    // Starting a new selection
    if (!checkIn || (checkIn && checkOut)) {
      if (isBlocked) {
        setRangeError("This date is already reserved.");
        return;
      }
      onSelectRange(iso, "");
      return;
    }

    // Selecting check-out
    if (iso <= checkIn) {
      if (isBlocked) {
        setRangeError("This date is already reserved.");
        return;
      }
      onSelectRange(iso, "");
      return;
    }

    if (rangeHasBlockedNight(checkIn, iso)) {
      setRangeError("Selected range overlaps an existing reservation. Pick earlier check-out.");
      return;
    }

    onSelectRange(checkIn, iso);
  };

  const canGoPrev = useMemo(() => {
    const now = new Date();
    const minMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return baseMonth > minMonth;
  }, [baseMonth]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() =>
            setBaseMonth(
              (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
            )
          }
          className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 text-[#222222] transition hover:bg-neutral-100 disabled:opacity-30 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="text-xs font-medium text-[#6A6A6A] dark:text-neutral-400">
          {!checkIn
            ? "Select check-in date"
            : !checkOut
            ? "Select check-out date"
            : "Selected stay dates"}
        </div>

        <button
          type="button"
          onClick={() =>
            setBaseMonth(
              (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
            )
          }
          className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 text-[#222222] transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {monthsToShow.map((monthDate) => {
          const year = monthDate.getFullYear();
          const month = monthDate.getMonth();
          const firstWeekday = new Date(year, month, 1).getDay();
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          const label = monthDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          });

          return (
            <div key={label} className="space-y-3">
              <div className="text-center text-sm font-semibold text-[#222222] dark:text-white">
                {label}
              </div>

              <div className="grid grid-cols-7 text-center text-xs font-medium text-[#6A6A6A] dark:text-neutral-400">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="py-1">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-1 text-center">
                {Array.from({ length: firstWeekday }).map((_, idx) => (
                  <div key={`pad-${idx}`} />
                ))}

                {Array.from({ length: daysInMonth }).map((_, dayIdx) => {
                  const dayNum = dayIdx + 1;
                  const iso = toIsoDate(new Date(year, month, dayNum));
                  const isPast = iso < todayIso;
                  const isBlocked = blockedSet.has(iso);
                  const isStart = iso === checkIn;
                  const isEnd = iso === checkOut;
                  const inRange =
                    Boolean(checkIn && checkOut) && iso > checkIn && iso < checkOut;

                  // Allow selecting a blocked date ONLY if it is the exact check-out turnover day after checkIn
                  const canSelectAsCheckout =
                    Boolean(checkIn && !checkOut && iso > checkIn && isBlocked) &&
                    !rangeHasBlockedNight(checkIn, iso);

                  const disabled = isPast || (isBlocked && !canSelectAsCheckout);

                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleDayClick(iso, isBlocked, isPast)}
                      className={cn(
                        "mx-auto flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold transition",
                        isStart || isEnd
                          ? "bg-[#222222] text-white dark:bg-[#FF385C]"
                          : inRange
                          ? "bg-neutral-100 text-[#222222] dark:bg-neutral-800 dark:text-white"
                          : disabled
                          ? "cursor-not-allowed text-neutral-300 line-through dark:text-neutral-600"
                          : "text-[#222222] hover:border hover:border-[#222222] dark:text-neutral-200 dark:hover:border-white"
                      )}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {rangeError && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {rangeError}
        </p>
      )}

      {(checkIn || checkOut) && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-[#6A6A6A] dark:text-neutral-400">
            Greyed-out dates are already booked
          </span>
          <button
            type="button"
            onClick={() => {
              setRangeError(null);
              onSelectRange("", "");
            }}
            className="text-xs font-semibold text-[#222222] underline hover:opacity-80 dark:text-neutral-200"
          >
            Clear dates
          </button>
        </div>
      )}
    </div>
  );
}
