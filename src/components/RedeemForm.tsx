"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, Mail, TriangleAlert } from "lucide-react";
import { REDEEM_METHODS, REDEEM_AMOUNT_CENTS, methodLabel } from "@/lib/redeem";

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
  const methodReady = Boolean(method && amountCents);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!method || !amountCents) return;
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/rewards/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents, method }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setMsg({ ok: false, text: data.error || "Redemption request failed." });
        return;
      }
      setMsg({
        ok: true,
        text: `Request #${data.seq} submitted (${methodLabel(method)}, $${(amountCents / 100).toFixed(2)}). Our team will review and email your code.`,
      });
      setMethod(null);
      setAmountCents(null);
      router.refresh();
    } catch {
      setLoading(false);
      setMsg({ ok: false, text: "Network error — please try again." });
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          1. Select gift card brand
        </p>
        <div className="grid grid-cols-2 gap-2">
          {REDEEM_METHODS.map((m) => {
            const active = method === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-brand-600 bg-brand-50 ring-2 ring-brand-100"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.logo}
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-auto max-w-[40px] shrink-0 object-contain"
                  aria-hidden="true"
                />
                <span className="text-sm font-bold text-slate-900">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {method && (
        <div>
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Choose amount
          </p>
          <div className="grid grid-cols-3 gap-2">
            {REDEEM_AMOUNT_CENTS.map((cents) => {
              const coins = Math.round(cents / coinRateCents);
              const disabled = coins > withdrawable;
              const active = amountCents === cents;
              return (
                <button
                  key={cents}
                  type="button"
                  onClick={() => setAmountCents(cents)}
                  disabled={disabled}
                  className={`rounded-xl border px-3 py-2.5 text-center transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-900 hover:border-emerald-300"
                  }`}
                >
                  <span className="block font-mono text-base font-extrabold tabular-nums">
                    ${(cents / 100).toFixed(0)}
                  </span>
                  <span
                    className={`block font-mono text-[11px] tabular-nums ${
                      active ? "text-emerald-100" : "text-slate-500"
                    }`}
                  >
                    {coins.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {amountCents
              ? `Deducts ${amountCoins.toLocaleString("en-US")} coins from your balance.`
              : "Tiers unlock as your withdrawable balance grows."}
          </p>
        </div>
      )}

      {method && (
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <Mail size={15} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
          <span>
            Digital code will be emailed to <strong className="text-slate-900">{defaultEmail}</strong>
          </span>
        </div>
      )}

      {msg && (
        <div
          role={msg.ok ? "status" : "alert"}
          className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            msg.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg.ok ? (
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <TriangleAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !enough || !methodReady}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {!enough ? (
          `Need ${(minCoins - withdrawable).toLocaleString("en-US")} more coins`
        ) : loading ? (
          <>
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            Submitting request…
          </>
        ) : (
          "Request gift card"
        )}
      </button>
    </form>
  );
}
