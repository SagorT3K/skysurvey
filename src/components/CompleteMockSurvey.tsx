"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

export default function CompleteMockSurvey({
  attemptId,
  disabled,
}: {
  attemptId: number;
  disabled: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"complete" | "screenout" | null>(null);
  const [error, setError] = useState("");

  async function finish(kind: "complete" | "screenout") {
    setLoading(kind);
    setError("");
    try {
      const res = await fetch(`/api/attempts/${attemptId}/${kind}`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setLoading(null);
      if (!res.ok) {
        setError(data.error || "Failed to submit");
        return;
      }
      router.push(data.redirect || "/dashboard");
      router.refresh();
    } catch {
      setLoading(null);
      setError("Network error — please try again.");
    }
  }

  return (
    <div className="mt-6 space-y-2.5">
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={() => finish("complete")}
        disabled={disabled || loading !== null}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
      >
        {loading === "complete" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
        {disabled ? "Already submitted" : loading === "complete" ? "Submitting…" : "Submit survey & claim coins"}
      </button>
      <button
        type="button"
        onClick={() => finish("screenout")}
        disabled={disabled || loading !== null}
        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
      >
        {loading === "screenout" ? "Submitting…" : "Simulate screenout (demo)"}
      </button>
    </div>
  );
}
