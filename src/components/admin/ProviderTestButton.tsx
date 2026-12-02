"use client";

import { useState } from "react";
import { Activity, LoaderCircle } from "lucide-react";

export default function ProviderTestButton({ providerKey }: { providerKey: string }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  async function runProbe() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/providers/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: providerKey }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok || !data.ok) {
        setResult({
          ok: false,
          message: data.error || "Probe failed",
        });
        return;
      }
      setResult({
        ok: true,
        message: data.note
          ? data.note
          : `Connected (${data.count} live offers, ${data.latencyMs}ms)`,
      });
    } catch {
      setLoading(false);
      setResult({ ok: false, message: "Network error during probe" });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={runProbe}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {loading ? (
          <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
        ) : (
          <Activity size={13} className="text-brand-600" aria-hidden="true" />
        )}
        Test connection
      </button>
      {result && (
        <span
          className={`text-xs font-semibold ${
            result.ok ? "text-emerald-700" : "text-red-600"
          }`}
        >
          {result.message}
        </span>
      )}
    </div>
  );
}
