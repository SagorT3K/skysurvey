"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Coins, Flame, LoaderCircle } from "lucide-react";

export default function DailyCheckIn({
  available,
  coins,
  streak,
}: {
  available: boolean;
  coins: number;
  streak: number;
}) {
  const router = useRouter();
  const [claimed, setClaimed] = useState(!available);
  const [currentStreak, setCurrentStreak] = useState(streak);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function checkIn() {
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/rewards/daily", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setMsg({ ok: false, text: data.error || "Check-in failed" });
        return;
      }
      setClaimed(true);
      if (typeof data.streak === "number") setCurrentStreak(data.streak);
      setMsg({ ok: true, text: `+${data.coins} coins claimed!` });
      router.refresh();
    } catch {
      setLoading(false);
      setMsg({ ok: false, text: "Network error — please try again." });
    }
  }

  return (
    <div className="card-fintech flex flex-col justify-between rounded-2xl p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Daily bonus
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-slate-900">Check-in streak</h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold tabular-nums text-amber-700 ring-1 ring-amber-200">
            <Flame size={13} aria-hidden="true" />
            {currentStreak}d
          </span>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-600">
          <Coins size={15} className="text-emerald-600" aria-hidden="true" />
          <span>
            <strong className="font-mono font-bold text-slate-900">+{coins} coins</strong> &amp; +2 trust score every 24h
          </span>
        </p>

        {msg && (
          <p
            className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
              msg.ok
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                : "bg-red-50 text-red-700 ring-1 ring-red-200"
            }`}
          >
            {msg.text}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={checkIn}
        disabled={claimed || loading}
        className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
          claimed
            ? "border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
            : "bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-60"
        }`}
      >
        {claimed ? (
          <>
            <Check size={16} aria-hidden="true" />
            Checked in today
          </>
        ) : loading ? (
          <>
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            Claiming…
          </>
        ) : (
          `Claim +${coins} coins`
        )}
      </button>
    </div>
  );
}
