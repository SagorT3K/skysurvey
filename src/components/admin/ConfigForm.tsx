"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, TriangleAlert } from "lucide-react";

const FIELDS: { key: string; label: string; hint: string }[] = [
  { key: "site_name", label: "Site name", hint: "Brand shown across the site" },
  { key: "coin_rate_cents", label: "1 coin value (US cents)", hint: "1 = 1 coin equals $0.01" },
  { key: "reward_share_percent", label: "Base reward share (%)", hint: "Level 1 percentage of router CPI credited to users" },
  { key: "min_cashout_coins", label: "Minimum cashout (coins)", hint: "500 coins = $5.00 at 1 cent/coin" },
  { key: "signup_bonus_coins", label: "Signup bonus (coins)", hint: "Granted after email verification (0 disables)" },
  { key: "referral_bonus_coins", label: "Referral bonus (coins)", hint: "Granted to inviter on separate-IP verified signups" },
  { key: "daily_bonus_coins", label: "Daily check-in bonus (coins)", hint: "Claimed once per 24 hours" },
  { key: "max_accounts_per_ip", label: "Max accounts per IP", hint: "0 = unlimited; positive value flags extra accounts" },
];

export default function ConfigForm({ initial }: { initial: Record<string, string | number> }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, String(v)])),
  );
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    const res = await fetch("/api/admin/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setMsg({ ok: false, text: data.error || "Save failed" });
      return;
    }
    setMsg({ ok: true, text: "Platform settings saved." });
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      {FIELDS.map((f) => (
        <div key={f.key}>
          <label htmlFor={`cfg-${f.key}`} className="mb-1 block text-sm font-semibold text-slate-700">
            {f.label}
          </label>
          <input
            id={`cfg-${f.key}`}
            value={values[f.key] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          />
          <p className="mt-1 text-xs text-slate-500">{f.hint}</p>
        </div>
      ))}

      {msg && (
        <p
          className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
            msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.ok ? <CheckCircle2 size={16} /> : <TriangleAlert size={16} />}
          {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {loading && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
        {loading ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
