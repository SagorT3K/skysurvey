"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { REDEEM_METHODS, REDEEM_AMOUNT_CENTS, methodLabel } from "@/lib/redeem";

// Gift cards are the only payout — no group step, just the brand list.
const GIFT_CARDS = REDEEM_METHODS;

export default function RedeemForm({
  withdrawable,
  minCoins,
  coinRateCents,
  defaultEmail,
}: {
  withdrawable: number;
  minCoins: number;
  coinRateCents: number;
  defaultEmail: string;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<string | null>(null);
  const [amountCents, setAmountCents] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const enough = withdrawable >= minCoins;
  const amountCoins = amountCents ? Math.round(amountCents / coinRateCents) : 0;
  const methodReady = !!method && !!amountCents;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!method || !amountCents) return;
    setMsg(null);
    setLoading(true);
    // Gift cards go to the account email — no destination input needed.
    const res = await fetch("/api/rewards/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountCents, method }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setMsg({ ok: false, text: data.error || "Request failed" });
      return;
    }
    setMsg({
      ok: true,
      text: `Request #${data.seq} submitted — ${methodLabel(method)}, $${(amountCents / 100).toFixed(2)}. Admin will review and pay.`,
    });
    setMethod(null);
    setAmountCents(null);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Step 1 — gift card brand */}
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-200">1 · Choose your gift card</p>
        <div className="flex flex-wrap gap-2">
          {GIFT_CARDS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                method === m.id
                  ? "border-brand-500 bg-brand-600 text-white"
                  : "border-white/15 bg-white/5 text-slate-300 hover:border-brand-400/60"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step 2 — fixed amount */}
      {method && (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-200">2 · Amount</p>
          <div className="grid grid-cols-3 gap-2">
            {REDEEM_AMOUNT_CENTS.map((cents) => {
              const coins = Math.round(cents / coinRateCents);
              return (
                <button
                  key={cents}
                  type="button"
                  onClick={() => setAmountCents(cents)}
                  disabled={coins > withdrawable}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    amountCents === cents
                      ? "border-emerald-400 bg-emerald-500 text-white"
                      : "border-white/15 bg-white/5 text-slate-200 hover:border-emerald-400/60"
                  }`}
                >
                  ${(cents / 100).toFixed(0)}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {amountCents
              ? `Costs ${amountCoins.toLocaleString()} coins (1 coin = $${(coinRateCents / 100).toFixed(2)}).`
              : "Higher options unlock as you collect more withdrawable coins."}
          </p>
        </div>
      )}

      {/* Gift cards go to the account email automatically — no address needed. */}
      {method && (
        <p className="rounded-lg bg-brand-500/10 px-3 py-2 text-sm text-slate-300">
          The gift card code will be emailed to <b>{defaultEmail}</b>.
        </p>
      )}

      {msg && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            msg.ok ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"
          }`}
        >
          {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !enough || !methodReady}
        className="w-full rounded-lg bg-emerald-500 py-2.5 font-semibold text-white hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {!enough
          ? `Need ${(minCoins - withdrawable).toLocaleString()} more withdrawable coins`
          : loading
            ? "Submitting..."
            : "Request redemption"}
      </button>
    </form>
  );
}
