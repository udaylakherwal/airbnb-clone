"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { useToast } from "./toast-context";

type AuthMode = "login" | "register";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authModalOpen: boolean;
  authMode: AuthMode;
  openAuthModal: (mode?: AuthMode) => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    is_host?: boolean;
  }) => Promise<User>;
  demoLogin: (role: "guest" | "host") => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  becomeHost: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const { showToast } = useToast();

  const refreshUser = useCallback(async () => {
    try {
      const current = await api.auth.session();
      setUser(current.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const openAuthModal = useCallback((mode: AuthMode = "login") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.auth.login(email, password);
      setUser(res.user);
      setAuthModalOpen(false);
      showToast(`Welcome back, ${res.user.name}`);
      return res.user;
    },
    [showToast]
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; is_host?: boolean }) => {
      const res = await api.auth.register(payload);
      setUser(res.user);
      setAuthModalOpen(false);
      showToast(`Welcome to Airbnb, ${res.user.name}`);
      return res.user;
    },
    [showToast]
  );

  const demoLogin = useCallback(
    async (role: "guest" | "host") => {
      const res = await api.auth.demoLogin(role);
      setUser(res.user);
      setAuthModalOpen(false);
      showToast(
        role === "host"
          ? `Signed in as Demo Host (${res.user.name})`
          : `Signed in as Demo Guest (${res.user.name})`
      );
      return res.user;
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await api.auth.logout();
    setUser(null);
    showToast("Logged out", "info");
  }, [showToast]);

  const becomeHost = useCallback(async () => {
    const updated = await api.users.becomeHost();
    setUser(updated);
    showToast("Host mode enabled! You can now publish listings.");
    return updated;
  }, [showToast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authModalOpen,
        authMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        demoLogin,
        logout,
        refreshUser,
        becomeHost,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
