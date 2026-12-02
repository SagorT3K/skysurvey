"use client";

import Link from "next/link";
import {
  Coins,
  Gauge,
  LayoutDashboard,
  Trophy,
  UserRound,
} from "lucide-react";
import Logo from "@/components/Logo";
import LogoutButton from "@/components/LogoutButton";
import NotificationBell from "@/components/NotificationBell";

const LINKS = [
  { href: "/dashboard", label: "Surveys", icon: LayoutDashboard, key: "surveys" },
  { href: "/rewards", label: "Rewards", icon: Coins, key: "rewards" },
  { href: "/leaderboard", label: "Board", icon: Trophy, key: "leaderboard" },
  { href: "/my-level", label: "Level", icon: Gauge, key: "mylevel" },
  { href: "/profile", label: "Profile", icon: UserRound, key: "profile" },
] as const;

export default function AppHeader({
  active,
  balance,
}: {
  active: "surveys" | "rewards" | "profile" | "leaderboard" | "mylevel";
  balance: number;
}) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo href="/dashboard" size="sm" />

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {LINKS.map(({ href, label, icon: Icon, key }) => {
              const isActive = active === key;
              return (
                <Link
                  key={key}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-brand-50 font-semibold text-brand-700 ring-1 ring-brand-200"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={15} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell />
            <Link
              href="/rewards"
              title="View balance & redeem gift cards"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-bold tabular-nums text-emerald-800 transition hover:bg-emerald-100"
            >
              <Coins size={15} className="text-emerald-600" aria-hidden="true" />
              <span>{balance.toLocaleString("en-US")}</span>
            </Link>
            <LogoutButton compactMobile />
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {LINKS.map(({ href, label, icon: Icon, key }) => {
            const isActive = active === key;
            return (
              <Link
                key={key}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  isActive ? "text-brand-600" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
