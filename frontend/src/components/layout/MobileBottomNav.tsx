"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, Home, Search, User } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, openAuthModal } = useAuth();

  const items = [
    { href: "/", label: "Explore", icon: Search, auth: false },
    { href: "/wishlist", label: "Wishlists", icon: Heart, auth: false },
    { href: "/trips", label: "Trips", icon: Compass, auth: false },
    { href: "/host", label: "Host", icon: Home, auth: false },
    { href: "/account", label: "Profile", icon: User, auth: true },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-neutral-200 bg-white py-2 md:hidden dark:border-neutral-800 dark:bg-[#121212]">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

        if (item.auth && !user) {
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => openAuthModal("login")}
              className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-neutral-500"
            >
              <Icon className="h-5 w-5" />
              <span>Log in</span>
            </button>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium transition",
              active
                ? "text-[#FF385C]"
                : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400"
            )}
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
