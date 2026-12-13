"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ListingForm } from "@/components/host/ListingForm";
import { useAuth } from "@/context/auth-context";

export default function NewListingPage() {
  const { user, loading, openAuthModal, demoLogin } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill={false} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <Link
            href="/host"
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Back to host dashboard"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Create a new listing</h1>
            <p className="text-sm text-[#6A6A6A] dark:text-neutral-400">
              Share your property with travelers worldwide
            </p>
          </div>
        </div>

        {!loading && !user ? (
          <div className="rounded-3xl border border-neutral-200 p-10 text-center dark:border-neutral-800">
            <h2 className="text-lg font-bold">Sign in to publish a listing</h2>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="btn-airbnb-gradient rounded-xl px-6 py-3 text-sm font-semibold text-white"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => demoLogin("host")}
                className="rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold dark:border-neutral-700"
              >
                Instant Demo Host
              </button>
            </div>
          </div>
        ) : (
          <ListingForm mode="create" />
        )}
      </main>

      <Footer />
    </div>
  );
}
