"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill={false} />
      <main className="mx-auto flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/60">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-[#222222] dark:text-white">
          Something went wrong
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#6A6A6A] dark:text-neutral-400">
          We hit an unexpected issue while loading this view. Try refreshing or head back to Explore.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="btn-airbnb-gradient rounded-xl px-6 py-3 text-sm font-semibold text-white"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold text-[#222222] dark:border-neutral-700 dark:text-white"
          >
            Back to Explore
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
