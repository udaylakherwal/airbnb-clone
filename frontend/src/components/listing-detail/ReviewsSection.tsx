"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";
import type { ReviewsResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ReviewsSectionProps {
  listingId: number;
  hostId: number;
  reviewsData: ReviewsResponse;
  onReviewAdded: () => void;
}

export function ReviewsSection({
  listingId,
  hostId,
  reviewsData,
  onReviewAdded,
}: ReviewsSectionProps) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const alreadyReviewed = Boolean(
    user && reviewsData.items.some((r) => r.author_id === user.id)
  );
  const isHost = Boolean(user && user.id === hostId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    setSubmitting(true);
    try {
      await api.reviews.create(listingId, {
        rating,
        cleanliness: rating,
        accuracy: rating,
        communication: rating,
        location: rating,
        checkin: rating,
        value: rating,
        comment,
      });
      showToast("Thanks for sharing your review!");
      setComment("");
      setShowForm(false);
      onReviewAdded();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not post review.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const breakdownRows = [
    { label: "Cleanliness", score: reviewsData.breakdown.cleanliness },
    { label: "Accuracy", score: reviewsData.breakdown.accuracy },
    { label: "Check-in", score: reviewsData.breakdown.checkin },
    { label: "Communication", score: reviewsData.breakdown.communication },
    { label: "Location", score: reviewsData.breakdown.location },
    { label: "Value", score: reviewsData.breakdown.value },
  ];

  return (
    <section id="reviews" className="space-y-8 border-t border-neutral-200 py-10 dark:border-neutral-800">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-2xl font-bold text-[#222222] dark:text-white">
          <Star className="h-6 w-6 fill-current" />
          <span>
            {reviewsData.review_count > 0
              ? `${reviewsData.rating_avg.toFixed(2)} · ${reviewsData.review_count} review${
                  reviewsData.review_count === 1 ? "" : "s"
                }`
              : "No reviews yet"}
          </span>
        </div>

        {!isHost && !alreadyReviewed && (
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal("login");
                return;
              }
              setShowForm((v) => !v);
            }}
            className="rounded-xl border border-neutral-900 px-4 py-2 text-sm font-semibold text-[#222222] transition hover:bg-neutral-100 dark:border-neutral-600 dark:text-white dark:hover:bg-neutral-800"
          >
            {showForm ? "Cancel" : "Write a review"}
          </button>
        )}
      </div>

      {/* Category Sub-Ratings Grid */}
      {reviewsData.review_count > 0 && (
        <div className="grid grid-cols-1 gap-x-12 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {breakdownRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4">
              <span className="text-sm text-[#222222] dark:text-neutral-300">
                {row.label}
              </span>
              <div className="flex items-center gap-2.5">
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-[#222222] dark:bg-white"
                    style={{ width: `${(row.score / 5) * 100}%` }}
                  />
                </div>
                <span className="w-7 text-right text-xs font-semibold tabular-nums">
                  {row.score.toFixed(1)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Write Review Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Your overall rating</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={cn(
                      "h-6 w-6 transition",
                      star <= rating
                        ? "fill-[#FF385C] text-[#FF385C]"
                        : "text-neutral-300 dark:text-neutral-600"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            required
            minLength={10}
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share what made your stay memorable (at least 10 characters)..."
            className="w-full rounded-xl border border-neutral-300 bg-white p-3 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
          />

          <button
            type="submit"
            disabled={submitting}
            className="btn-airbnb-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Publish review"}
          </button>
        </form>
      )}

      {/* Review Cards */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {reviewsData.items.map((review) => (
          <article key={review.id} className="space-y-3">
            <div className="flex items-center gap-3">
              <Avatar
                src={review.author.avatar_url}
                name={review.author.name}
                className="h-11 w-11"
                textClassName="text-sm"
              />
              <div>
                <div className="font-semibold text-[#222222] dark:text-white">
                  {review.author.name}
                </div>
                <div className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                  {new Date(review.created_at).toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "h-3.5 w-3.5",
                    i < review.rating
                      ? "fill-[#222222] text-[#222222] dark:fill-white dark:text-white"
                      : "text-neutral-300 dark:text-neutral-700"
                  )}
                />
              ))}
            </div>

            <p className="text-sm leading-relaxed text-[#222222] dark:text-neutral-300">
              {review.comment}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
