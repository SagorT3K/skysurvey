"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Menu,
  Plug,
  Radio,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/redeems", label: "Redeem requests", icon: Receipt },
  { href: "/admin/postbacks", label: "Router postbacks", icon: Radio },
  { href: "/admin/providers", label: "Survey providers", icon: Plug },
  { href: "/admin/config", label: "Settings", icon: SlidersHorizontal },
] as const;

export default function AdminNav({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0b1220] p-5 text-slate-300 md:flex">
        <Link href="/admin" className="mb-8 flex items-center gap-2.5 text-base font-extrabold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <ShieldCheck size={17} strokeWidth={2.25} aria-hidden="true" />
          </span>
          <span>SkySurvey Admin</span>
        </Link>

        <nav aria-label="Admin navigation" className="space-y-1 text-sm">
          {NAV.map(({ icon: Icon, ...n }) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 font-medium transition ${
                  active
                    ? "bg-brand-600 font-semibold text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-white/10 pt-5 text-xs text-slate-400">
          <p className="truncate font-medium text-slate-300">{adminEmail}</p>
          <div className="mt-2.5">
            <LogoutButton tone="dark" />
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar + Drawer */}
      <div className="sticky top-0 z-40 border-b border-slate-200 bg-[#0b1220] text-white md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/admin" className="flex items-center gap-2 text-sm font-extrabold text-white">
            <ShieldCheck size={17} className="text-brand-400" aria-hidden="true" />
            SkySurvey Admin
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {mobileOpen && (
          <nav className="space-y-1 border-t border-white/10 px-4 py-3 text-sm">
            {NAV.map(({ icon: Icon, ...n }) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 ${
                  isActive(n.href) ? "bg-brand-600 font-semibold text-white" : "text-slate-300"
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                {n.label}
              </Link>
            ))}
            <div className="border-t border-white/10 pt-2">
              <LogoutButton tone="dark" />
            </div>
          </nav>
        )}
      </div>
    </>
  );
}
