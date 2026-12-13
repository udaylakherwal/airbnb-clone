"use client";

import React, { useEffect, useState } from "react";
import { Home, Sparkles, UserCheck } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import { Modal } from "@/components/ui/Modal";

export function AuthModal() {
  const { authModalOpen, authMode, closeAuthModal, login, register, demoLogin } = useAuth();
  const [mode, setMode] = useState<"login" | "register">(authMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(authMode);
    setError(null);
  }, [authMode, authModalOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "register" && name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (password.trim().length < 6) {
      setError("Password must be at least 6 non-whitespace characters.");
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({ name, email, password, is_host: isHost });
      }
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: "guest" | "host") => {
    setError(null);
    setSubmitting(true);
    try {
      await demoLogin(role);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={authModalOpen}
      onClose={closeAuthModal}
      title={mode === "login" ? "Log in" : "Sign up"}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        <div>
          <h3 className="text-xl font-semibold text-[#222222] dark:text-neutral-100">
            Welcome to Airbnb
          </h3>
          <p className="mt-1 text-sm text-[#6A6A6A] dark:text-neutral-400">
            {mode === "login"
              ? "Sign in to reserve stays, manage trips, or host homes."
              : "Create an account to save wishlists, book stays, or host."}
          </p>
        </div>

        <div className="flex rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              mode === "login"
                ? "bg-white text-[#222222] shadow-sm dark:bg-neutral-900 dark:text-white"
                : "text-neutral-600 dark:text-neutral-400"
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              mode === "register"
                ? "bg-white text-[#222222] shadow-sm dark:bg-neutral-900 dark:text-white"
                : "text-neutral-600 dark:text-neutral-400"
            }`}
          >
            Sign up
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-400">
                Full name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#222222] outline-none transition focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:border-neutral-400"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-400">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#222222] outline-none transition focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:border-neutral-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-400">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#222222] outline-none transition focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:border-neutral-400"
            />
          </div>

          {mode === "register" && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 p-3 text-sm dark:border-neutral-800">
              <input
                type="checkbox"
                checked={isHost}
                onChange={(e) => setIsHost(e.target.checked)}
                className="h-4 w-4 rounded accent-[#FF385C]"
              />
              <span className="text-neutral-700 dark:text-neutral-300">
                Also enable Host mode so I can list properties
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-airbnb-gradient w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
              ? "Continue"
              : "Agree and continue"}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-neutral-200 dark:border-neutral-800" />
          <span className="mx-3 shrink text-xs font-medium text-neutral-500">
            Instant evaluation accounts
          </span>
          <div className="flex-grow border-t border-neutral-200 dark:border-neutral-800" />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDemo("guest")}
            className="flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#222222] transition hover:border-neutral-900 hover:bg-neutral-50 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:border-neutral-400"
          >
            <UserCheck className="h-4 w-4 text-[#FF385C]" />
            <span>Demo Guest</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDemo("host")}
            className="flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#222222] transition hover:border-neutral-900 hover:bg-neutral-50 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:border-neutral-400"
          >
            <Home className="h-4 w-4 text-[#FF385C]" />
            <span>Demo Host</span>
          </button>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-neutral-500">
          <Sparkles className="h-3.5 w-3.5 text-[#FF385C]" />
          <span>
            Credentials: <code>guest@airbnb.demo</code> / <code>host@airbnb.demo</code> (pw:{" "}
            <code>password123</code>)
          </span>
        </p>
      </div>
    </Modal>
  );
}
