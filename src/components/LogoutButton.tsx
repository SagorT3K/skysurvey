"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton({
  tone = "light",
  compactMobile = false,
}: {
  tone?: "light" | "dark";
  compactMobile?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const cls =
    tone === "dark"
      ? "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
      : "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 sm:px-3";

  return (
    <button
      type="button"
      disabled={loading}
      aria-label="Sign out"
      title="Sign out"
      onClick={async () => {
        setLoading(true);
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className={cls}
    >
      <LogOut size={16} aria-hidden="true" />
      <span className={compactMobile ? "sr-only sm:not-sr-only" : undefined}>
        {loading ? "Signing out…" : "Sign out"}
      </span>
    </button>
  );
}
