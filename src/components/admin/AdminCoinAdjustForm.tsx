"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, LoaderCircle } from "lucide-react";

export default function AdminCoinAdjustForm({ userId }: { userId: number }) {
  const router = useRouter();
  const [coins, setCoins] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coins: Number(coins), reason }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setMsg({ ok: false, text: data.error || "Adjustment failed" });
        return;
      }
      setCoins("");
      setReason("");
      setMsg({
        ok: true,
        text: `Applied ${data.coins > 0 ? `+${data.coins}` : data.coins} coins.`,
      });
      router.refresh();
    } catch {
      setLoading(false);
      setMsg({ ok: false, text: "Network error" });
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-600">
        <Coins size={15} className="text-brand-600" aria-hidden="true" />
        Manual coin adjustment
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        Credit or debit coins with an audit entry and user notification.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[140px_1fr_auto]">
        <input
          type="number"
          required
          step={1}
          value={coins}
          onChange={(e) => setCoins(e.target.value)}
          placeholder="e.g. 50 or -50"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono outline-none focus:border-brand-600"
        />
        <input
          type="text"
          required
          minLength={3}
          maxLength={200}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (shown to user, e.g. Missing survey credit)"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-600"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading && <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />}
          Apply
        </button>
      </div>
      {msg && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${
            msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}
