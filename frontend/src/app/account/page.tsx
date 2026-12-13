"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Home, Moon, ShieldCheck, Sun, User as UserIcon } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { useToast } from "@/context/toast-context";
import { api, ApiError } from "@/lib/api";

export default function AccountPage() {
  const { user, loading, openAuthModal, demoLogin, refreshUser, becomeHost } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setBio(user.bio || "");
    setAvatarUrl(user.avatar_url || "");
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.users.updateProfile({
        name,
        bio,
        avatar_url: avatarUrl,
      });
      await refreshUser();
      showToast("Profile updated");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not save profile.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar showSearchPill={false} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-24 pt-10 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#222222] dark:text-white">
          Account
        </h1>

        {!loading && !user ? (
          <div className="mt-8 rounded-3xl border border-neutral-200 bg-neutral-50 p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <UserIcon className="mx-auto h-10 w-10 text-[#FF385C]" />
            <h2 className="mt-4 text-xl font-bold">Sign in to manage your account</h2>
            <p className="mt-2 text-sm text-[#6A6A6A] dark:text-neutral-400">
              Update your profile, switch between Guest & Host roles, and manage preferences.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="btn-airbnb-gradient rounded-xl px-6 py-3 text-sm font-semibold text-white"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => demoLogin("guest")}
                className="rounded-xl border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-[#222222] dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
              >
                Demo Guest
              </button>
            </div>
          </div>
        ) : (
          user && (
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12">
              {/* Left Summary */}
              <div className="space-y-4 md:col-span-4">
                <div className="rounded-3xl border border-neutral-200 bg-white p-6 text-center shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                  <Avatar
                    src={user.avatar_url}
                    name={user.name}
                    className="mx-auto h-24 w-24"
                    textClassName="text-3xl"
                  />
                  <h2 className="mt-4 text-xl font-bold">{user.name}</h2>
                  <p className="text-xs text-[#6A6A6A] dark:text-neutral-400">
                    {user.email}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-[#FF385C] dark:bg-rose-950/60">
                      {user.is_host ? "Host Account" : "Guest Account"}
                    </span>
                    {user.is_superhost && (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        Superhost
                      </span>
                    )}
                  </div>
                </div>

                {/* Identity Verification Placeholder */}
                <div className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 font-semibold">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    <span>Identity Verification</span>
                  </div>
                  <p className="mt-2 text-xs text-[#6A6A6A] dark:text-neutral-400">
                    {user.is_verified
                      ? "Demo identity badge active. Full government ID & selfie verification integration: Coming Soon."
                      : "Government ID & selfie verification integration: Coming Soon."}
                  </p>
                </div>
              </div>

              {/* Right Edit Form & Settings */}
              <div className="space-y-6 md:col-span-8">
                <form
                  onSubmit={handleSave}
                  className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <h3 className="text-lg font-semibold">Personal info</h3>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Display name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Avatar URL
                    </label>
                    <input
                      type="url"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Bio
                    </label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tell guests or hosts a little about yourself..."
                      className="w-full rounded-xl border border-neutral-300 bg-white p-3.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-airbnb-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </form>

                {/* Host Mode & Theme */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
                    <div className="flex items-center gap-2 font-semibold">
                      <Home className="h-5 w-5 text-[#FF385C]" />
                      <span>Hosting</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#6A6A6A] dark:text-neutral-400">
                      {user.is_host
                        ? "Host tools are active on your account."
                        : "Enable host mode to publish listings and receive bookings."}
                    </p>
                    {user.is_host ? (
                      <Link
                        href="/host"
                        className="mt-4 inline-block rounded-xl bg-[#222222] px-4 py-2 text-xs font-semibold text-white dark:bg-[#FF385C]"
                      >
                        Go to Host Dashboard
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={becomeHost}
                        className="mt-4 rounded-xl bg-[#222222] px-4 py-2 text-xs font-semibold text-white dark:bg-[#FF385C]"
                      >
                        Become a Host
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
                    <div className="flex items-center gap-2 font-semibold">
                      {theme === "light" ? (
                        <Sun className="h-5 w-5 text-amber-500" />
                      ) : (
                        <Moon className="h-5 w-5 text-sky-400" />
                      )}
                      <span>Appearance</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#6A6A6A] dark:text-neutral-400">
                      Currently using {theme} theme.
                    </p>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="mt-4 rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold dark:border-neutral-700"
                    >
                      Switch to {theme === "light" ? "dark" : "light"} mode
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        )}
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
