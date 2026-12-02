"use client";

import { useCallback, useRef, useState } from "react";

export type LedgerEntry = {
  id: number;
  category: string | null;
  type: string;
  description: string | null;
  coins: number;
  createdAt: string;
};

const PAGE_SIZE = 25;

const TYPE_FILTERS = [
  { id: "all", label: "All" },
  { id: "survey", label: "Surveys" },
  { id: "bonus", label: "Bonuses" },
  { id: "referral", label: "Referrals" },
  { id: "redeem", label: "Redemptions" },
  { id: "reversal", label: "Reversals" },
] as const;

export default function CoinLedger({ initial }: { initial: LedgerEntry[] }) {
  const [filter, setFilter] = useState<string>("all");
  const [entries, setEntries] = useState<LedgerEntry[]>(initial);
  const [cursor, setCursor] = useState<number | null>(
    initial.length === PAGE_SIZE ? initial[initial.length - 1].id : null,
  );
  const [loading, setLoading] = useState(false);
  const inflight = useRef(false);

  const fetchBatch = useCallback(async (nextFilter: string, beforeId: number | null, reset: boolean) => {
    if (inflight.current) return;
    inflight.current = true;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (nextFilter !== "all") params.set("type", nextFilter);
      if (beforeId !== null) params.set("before", String(beforeId));
      const res = await fetch(`/api/ledger?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const batch: LedgerEntry[] = data.entries ?? [];
      setEntries((prev) => (reset ? batch : [...prev, ...batch]));
      setCursor(batch.length === PAGE_SIZE ? batch[batch.length - 1].id : null);
    } catch {
      // keep existing state
    } finally {
      setLoading(false);
      inflight.current = false;
    }
  }, []);

  function switchFilter(next: string) {
    if (next === filter) return;
    setFilter(next);
    fetchBatch(next, null, true);
  }

  return (
    <div className="mt-3">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {TYPE_FILTERS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchFilter(t.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filter === t.id
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card-fintech max-h-[28rem] overflow-y-auto rounded-2xl">
        {entries.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No matching ledger entries yet.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Details</th>
                <th className="hidden px-5 py-3 sm:table-cell">Date</th>
                <th className="px-5 py-3 text-right">Coins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {entries.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-700">
                      {t.category || t.type.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{t.description || "—"}</td>
                  <td className="hidden whitespace-nowrap px-5 py-3 text-xs tabular-nums text-slate-400 sm:table-cell">
                    {new Date(t.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-bold tabular-nums">
                    <span className={t.coins >= 0 ? "text-emerald-700" : "text-red-600"}>
                      {t.coins >= 0 ? "+" : ""}
                      {t.coins.toLocaleString("en-US")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {cursor !== null && (
          <div className="border-t border-slate-100 bg-slate-50 p-3 text-center">
            <button
              type="button"
              onClick={() => fetchBatch(filter, cursor, false)}
              disabled={loading}
              className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              {loading ? "Loading…" : "Load older entries"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
