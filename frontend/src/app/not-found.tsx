import Link from "next/link";
import { Compass } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill />
      <main className="mx-auto flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-[#FF385C] dark:bg-rose-950/60">
          <Compass className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#222222] dark:text-white">
          We can&apos;t seem to find that page
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#6A6A6A] dark:text-neutral-400">
          Error code: 404. The stay or page you&apos;re looking for may have moved or is no longer listed.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="btn-airbnb-gradient rounded-xl px-6 py-3 text-sm font-semibold text-white"
          >
            Back to Explore
          </Link>
          <Link
            href="/trips"
            className="rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold text-[#222222] hover:border-neutral-900 dark:border-neutral-700 dark:text-white"
          >
            View My Trips
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
