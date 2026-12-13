"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Compass,
  Heart,
  Home,
  LogOut,
  MapPin,
  Menu,
  Minus,
  Moon,
  Plus,
  Search,
  Sun,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { POPULAR_DESTINATIONS } from "@/lib/constants";
import { useTheme } from "@/context/theme-context";
import { Avatar } from "@/components/ui/Avatar";
import { cn, formatDateRange, getTodayIso } from "@/lib/utils";

export interface NavbarSearchState {
  location: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  infants: number;
}

interface NavbarProps {
  showSearchPill?: boolean;
  searchState?: NavbarSearchState;
  onSearchSubmit?: (next: NavbarSearchState) => void;
  onResetExplore?: () => void;
}

export function Navbar({
  showSearchPill = true,
  searchState,
  onSearchSubmit,
  onResetExplore,
}: NavbarProps) {
  const router = useRouter();
  const { user, openAuthModal, logout, demoLogin } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"where" | "dates" | "guests">("where");

  const [location, setLocation] = useState(searchState?.location || "");
  const [checkIn, setCheckIn] = useState(searchState?.checkIn || "");
  const [checkOut, setCheckOut] = useState(searchState?.checkOut || "");
  const [adults, setAdults] = useState(searchState?.adults ?? 1);
  const [children, setChildren] = useState(searchState?.children ?? 0);
  const [infants, setInfants] = useState(searchState?.infants ?? 0);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!searchState) return;
    setLocation(searchState.location || "");
    setCheckIn(searchState.checkIn || "");
    setCheckOut(searchState.checkOut || "");
    setAdults(searchState.adults ?? 1);
    setChildren(searchState.children ?? 0);
    setInfants(searchState.infants ?? 0);
  }, [searchState]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const totalGuests = adults + children;
  const today = getTodayIso();

  const submitSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const nextState: NavbarSearchState = {
      location: location.trim(),
      checkIn,
      checkOut,
      adults,
      children,
      infants,
    };
    setSearchOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(nextState);
    } else {
      const params = new URLSearchParams();
      if (nextState.location) params.set("location", nextState.location);
      if (nextState.checkIn) params.set("checkIn", nextState.checkIn);
      if (nextState.checkOut) params.set("checkOut", nextState.checkOut);
      if (totalGuests > 1) params.set("guests", String(totalGuests));
      router.push(params.toString() ? `/?${params.toString()}` : "/");
    }
  };

  const clearSearch = () => {
    setLocation("");
    setCheckIn("");
    setCheckOut("");
    setAdults(1);
    setChildren(0);
    setInfants(0);
    if (onSearchSubmit) {
      onSearchSubmit({
        location: "",
        checkIn: "",
        checkOut: "",
        adults: 1,
        children: 0,
        infants: 0,
      });
    }
    setSearchOpen(false);
  };

  const handleHostLink = () => {
    setMenuOpen(false);
    if (!user) {
      openAuthModal("login");
      return;
    }
    router.push("/host");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-[#121212]/95">
      <div className="mx-auto flex h-20 max-w-[1760px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 xl:px-20">
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={() => {
            if (onResetExplore) onResetExplore();
          }}
          className="flex shrink-0 items-center gap-2 text-[#FF385C] transition hover:opacity-90"
          aria-label="Airbnb home"
        >
          <svg
            viewBox="0 0 32 32"
            className="h-8 w-8 fill-current"
            aria-hidden="true"
          >
            <path d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415.001.228c0 4.062-2.877 6.478-6.357 6.478-2.224 0-4.556-1.258-6.709-3.386l-.257-.26-.172-.179h-.011l-.176.185c-2.044 2.1-4.267 3.42-6.414 3.615l-.28.019-.267.006C5.377 31 2.5 28.584 2.5 24.522l.005-.469c.026-.928.23-1.768.83-3.244l.216-.524c.966-2.298 6.084-12.928 7.1-14.836l.533-1.025C12.537 1.963 13.992 1 16 1zm0 2c-1.239 0-2.053.539-2.987 2.21l-.523 1.008c-1.926 3.776-6.06 12.43-7.031 14.692l-.345.836c-.427 1.071-.573 1.655-.605 2.24l-.009.33v.206c0 2.938 1.997 4.478 4.357 4.478 1.638 0 3.556-1.044 5.479-3.153l.325-.364.33-.384c.237-.28.573-.441.93-.441.356 0 .692.161.93.441l.329.384.325.364c1.924 2.109 3.842 3.153 5.48 3.153 2.36 0 4.357-1.54 4.357-4.478l-.004-.353c-.032-.584-.178-1.168-.605-2.24l-.345-.836c-.971-2.262-5.105-10.916-7.031-14.692l-.523-1.008C18.053 3.539 17.24 3 16 3zm0 11.5c1.933 0 3.5 1.567 3.5 3.5s-1.567 3.5-3.5 3.5-3.5-1.567-3.5-3.5 1.567-3.5 3.5-3.5zm0 2c-.828 0-1.5.672-1.5 1.5s.672 1.5 1.5 1.5 1.5-.672 1.5-1.5-.672-1.5-1.5-1.5z" />
          </svg>
          <span className="hidden text-xl font-extrabold tracking-tight sm:inline">
            airbnb
          </span>
        </Link>

        {/* Center Compact Search Pill */}
        {showSearchPill && (
          <div ref={searchRef} className="relative min-w-0 flex-1 max-w-[400px] lg:max-w-[460px]">
            <div className="flex w-full items-center justify-between rounded-full border border-neutral-300 bg-white py-1.5 pl-4 pr-1.5 shadow-sm transition hover:shadow-md dark:border-neutral-700 dark:bg-neutral-900">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("where");
                  setSearchOpen(true);
                }}
                className="flex-1 truncate px-2 text-left text-sm font-semibold text-[#222222] dark:text-neutral-100"
              >
                {location || "Anywhere"}
              </button>
              <span className="h-5 w-px bg-neutral-300 dark:bg-neutral-700" />
              <button
                type="button"
                onClick={() => {
                  setActiveTab("dates");
                  setSearchOpen(true);
                }}
                className="hidden sm:block truncate px-3 text-sm font-semibold text-[#222222] dark:text-neutral-100"
              >
                {formatDateRange(checkIn, checkOut)}
              </button>
              <span className="hidden lg:block h-5 w-px bg-neutral-300 dark:bg-neutral-700" />
              <button
                type="button"
                onClick={() => {
                  setActiveTab("guests");
                  setSearchOpen(true);
                }}
                className="hidden lg:block truncate px-3 text-sm text-[#6A6A6A] dark:text-neutral-400"
              >
                {totalGuests > 1 || children > 0
                  ? `${totalGuests} guest${totalGuests > 1 ? "s" : ""}`
                  : "Add guests"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("where");
                  setSearchOpen((prev) => !prev);
                }}
                aria-label="Open search"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF385C] text-white transition hover:bg-[#E00B41]"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>

            {/* Expanded Search Popover */}
            {searchOpen && (
              <div className="fixed inset-x-4 top-22 z-50 mx-auto max-w-3xl rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl sm:absolute sm:inset-x-auto sm:left-1/2 sm:top-14 sm:w-[680px] sm:-translate-x-1/2 dark:border-neutral-700 dark:bg-neutral-900">
                <form onSubmit={submitSearch} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1.5 rounded-full bg-neutral-100 p-1 dark:bg-neutral-800">
                      {(["where", "dates", "guests"] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setActiveTab(tab)}
                          className={cn(
                            "rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition",
                            activeTab === tab
                              ? "bg-white text-[#222222] shadow-sm dark:bg-neutral-900 dark:text-white"
                              : "text-neutral-600 dark:text-neutral-400"
                          )}
                        >
                          {tab === "where"
                            ? "Where"
                            : tab === "dates"
                            ? "When"
                            : "Who"}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSearchOpen(false)}
                      className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      aria-label="Close search popover"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {activeTab === "where" && (
                    <div className="space-y-3">
                      <div className="relative">
                        <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                        <input
                          type="text"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="Search destinations (e.g., Aspen, Kyoto, Santorini, Paris)"
                          className="w-full rounded-2xl border border-neutral-300 bg-neutral-50 py-3 pl-10 pr-4 text-sm text-[#222222] outline-none focus:border-neutral-900 focus:bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                          autoFocus
                        />
                      </div>
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                          Popular destinations
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {POPULAR_DESTINATIONS.map((dest) => (
                            <button
                              key={dest.city}
                              type="button"
                              onClick={() => {
                                setLocation(dest.city);
                                setActiveTab("dates");
                              }}
                              className={cn(
                                "rounded-xl border p-2.5 text-left transition hover:border-neutral-900 dark:hover:border-neutral-400",
                                location.toLowerCase() === dest.city.toLowerCase()
                                  ? "border-neutral-900 bg-neutral-50 dark:border-white dark:bg-neutral-800"
                                  : "border-neutral-200 dark:border-neutral-800"
                              )}
                            >
                              <div className="text-sm font-semibold text-[#222222] dark:text-white">
                                {dest.city}
                              </div>
                              <div className="truncate text-xs text-neutral-500">
                                {dest.region}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "dates" && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                          <Calendar className="h-3.5 w-3.5" />
                          Check-in
                        </label>
                        <input
                          type="date"
                          min={today}
                          value={checkIn}
                          onChange={(e) => {
                            setCheckIn(e.target.value);
                            if (checkOut && e.target.value >= checkOut) {
                              setCheckOut("");
                            }
                          }}
                          className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#222222] dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                          <Calendar className="h-3.5 w-3.5" />
                          Check-out
                        </label>
                        <input
                          type="date"
                          min={checkIn || today}
                          value={checkOut}
                          onChange={(e) => setCheckOut(e.target.value)}
                          className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#222222] dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                        />
                      </div>
                    </div>
                  )}

                  {activeTab === "guests" && (
                    <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {[
                        {
                          label: "Adults",
                          sub: "Ages 13 or above",
                          val: adults,
                          min: 1,
                          set: setAdults,
                        },
                        {
                          label: "Children",
                          sub: "Ages 2–12",
                          val: children,
                          min: 0,
                          set: setChildren,
                        },
                        {
                          label: "Infants",
                          sub: "Under 2",
                          val: infants,
                          min: 0,
                          set: setInfants,
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between py-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#222222] dark:text-white">
                              {row.label}
                            </div>
                            <div className="text-xs text-neutral-500">{row.sub}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              disabled={row.val <= row.min}
                              onClick={() => row.set(Math.max(row.min, row.val - 1))}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition hover:border-neutral-900 disabled:opacity-35 dark:border-neutral-700 dark:text-neutral-200"
                              aria-label={`Decrease ${row.label}`}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-medium tabular-nums">
                              {row.val}
                            </span>
                            <button
                              type="button"
                              onClick={() => row.set(row.val + 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition hover:border-neutral-900 dark:border-neutral-700 dark:text-neutral-200"
                              aria-label={`Increase ${row.label}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-neutral-200 pt-3 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="text-sm font-semibold text-neutral-600 underline hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    >
                      Clear all
                    </button>
                    <button
                      type="submit"
                      className="btn-airbnb-gradient flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white"
                    >
                      <Search className="h-4 w-4" />
                      Search
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* Right Utility & Profile Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleHostLink}
            className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-[#222222] transition hover:bg-neutral-100 lg:inline-flex dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            {user?.is_host ? "Host dashboard" : "Airbnb your home"}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#222222] transition hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
            aria-label="Toggle dark mode"
            title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          >
            {theme === "light" ? (
              <Moon className="h-[18px] w-[18px]" />
            ) : (
              <Sun className="h-[18px] w-[18px]" />
            )}
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-full border border-neutral-300 bg-white py-1.5 pl-3 pr-1.5 transition hover:shadow-md dark:border-neutral-700 dark:bg-neutral-900"
              aria-label="Open user menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-4 w-4 text-[#222222] dark:text-neutral-200" />
              {user ? (
                <Avatar src={user.avatar_url} name={user.name} className="h-8 w-8" textClassName="text-xs" />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-500 text-white">
                  <UserIcon className="h-4 w-4" />
                </div>
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-13 z-50 w-64 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                {user ? (
                  <>
                    <div className="border-b border-neutral-100 px-4 py-2.5 dark:border-neutral-800">
                      <div className="truncate text-sm font-semibold text-[#222222] dark:text-white">
                        {user.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                        <span className="truncate">{user.email}</span>
                        <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#FF385C] dark:bg-rose-950/60">
                          {user.is_host ? "Host" : "Guest"}
                        </span>
                      </div>
                    </div>

                    <Link
                      href="/trips"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#222222] hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <Compass className="h-4 w-4 text-neutral-500" />
                      My Trips
                    </Link>
                    <Link
                      href="/wishlist"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#222222] hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <Heart className="h-4 w-4 text-neutral-500" />
                      Wishlists
                    </Link>
                    <Link
                      href="/host"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#222222] hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <Home className="h-4 w-4 text-neutral-500" />
                      {user.is_host ? "Host Dashboard" : "Become a Host"}
                    </Link>
                    <Link
                      href="/account"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#222222] hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <UserIcon className="h-4 w-4 text-neutral-500" />
                      Account
                    </Link>

                    <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />

                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await demoLogin(user.is_host ? "guest" : "host");
                      }}
                      className="flex w-full items-center justify-between px-4 py-2 text-left text-xs font-medium text-neutral-600 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:bg-neutral-800"
                    >
                      <span>
                        Switch to {user.is_host ? "Demo Guest" : "Demo Host"}
                      </span>
                      <span className="text-[#FF385C]">Quick switch</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await logout();
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:text-neutral-300 dark:hover:bg-neutral-800"
                    >
                      <LogOut className="h-4 w-4 text-neutral-500" />
                      Log out
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openAuthModal("register");
                      }}
                      className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-[#222222] hover:bg-neutral-50 dark:text-white dark:hover:bg-neutral-800"
                    >
                      Sign up
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openAuthModal("login");
                      }}
                      className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      Log in
                    </button>
                    <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await demoLogin("guest");
                      }}
                      className="block w-full px-4 py-2 text-left text-xs font-semibold text-[#FF385C] hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      Instant Demo Guest
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await demoLogin("host");
                      }}
                      className="block w-full px-4 py-2 text-left text-xs font-semibold text-[#FF385C] hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      Instant Demo Host
                    </button>
                    <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />
                    <button
                      type="button"
                      onClick={handleHostLink}
                      className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      Airbnb your home
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
