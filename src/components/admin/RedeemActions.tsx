"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RedeemActions({
  redeemId,
  status,
}: {
  redeemId: number;
  status: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"idle" | "paid" | "reject">("idle");
  const [note, setNote] = useState("");

  async function act(action: "paid" | "reject") {
    setLoading(action);
    setError("");
    const res = await fetch(`/api/admin/redeems/${redeemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading("");
    setMode("idle");
    setNote("");
    if (!res.ok) {
      setError(data.error || "Action failed");
      return;
    }
    router.refresh();
  }

  if (status !== "pending" && status !== "approved") {
    return (
      <div className="flex items-center gap-2 text-xs">
        {error && <span className="text-red-600">{error}</span>}
        {status === "rejected" && <span className="text-slate-400">Rejected — coins refunded</span>}
      </div>
    );
  }

  if (mode !== "idle") {
    const isPay = mode === "paid";
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {error && <span className="text-red-600">{error}</span>}
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={isPay ? "Optional voucher code / note" : "Optional rejection reason"}
          className="w-56 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
        />
        <button
          type="button"
          onClick={() => act(mode)}
          disabled={!!loading}
          className={`rounded-lg px-3 py-1.5 font-bold text-white disabled:opacity-50 ${
            isPay ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {loading ? "Saving…" : isPay ? "Confirm & email" : "Reject & refund"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("idle");
            setNote("");
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-xs">
      {error && <span className="text-red-600">{error}</span>}
      <button
        type="button"
        onClick={() => setMode("paid")}
        disabled={!!loading}
        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        Release payment
      </button>
      <button
        type="button"
        onClick={() => setMode("reject")}
        disabled={!!loading}
        className="rounded-lg border border-red-200 bg-white px-3 py-1.5 font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        Reject &amp; refund
      </button>
    </div>
  );
}
