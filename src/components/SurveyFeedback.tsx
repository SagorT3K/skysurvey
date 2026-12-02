"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Coins, LoaderCircle } from "lucide-react";

const REASONS = [
  "The survey quota was already full",
  "Your profile did not match this study",
  "Answer quality or speed failed the partner's check",
  "You had already taken a similar survey",
];

export default function SurveyFeedback({
  attemptId,
  outcome,
  coins,
  surveyTitle,
}: {
  attemptId: number;
  outcome: "completed" | "screenout";
  coins: number;
  surveyTitle: string;
}) {
  const router = useRouter();
  const [stars, setStars] = useState(0);
  const [loading, setLoading] = useState(false);
  const completed = outcome === "completed";

  async function complete() {
    setLoading(true);
    await fetch(`/api/attempts/${attemptId}/acknowledge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stars }),
    });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex-1 px-4 py-10">
      <div className="card-fintech mx-auto max-w-md overflow-hidden rounded-2xl">
        <div className={`h-1.5 w-full ${completed ? "bg-emerald-600" : "bg-amber-500"}`} />

        <div className="px-6 pb-7 pt-8 text-center sm:px-8">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              completed
                ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"
                : "bg-amber-50 text-amber-600 ring-1 ring-amber-200"
            }`}
          >
            {completed ? (
              <Check size={32} strokeWidth={2.8} aria-hidden="true" />
            ) : (
              <AlertTriangle size={30} aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {completed ? "Survey completed!" : "Screened out"}
          </h1>

          {completed ? (
            <p className="mt-2 text-sm text-slate-600">
              <strong className="text-slate-900">{surveyTitle}</strong> is done and your reward is
              in your balance.
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              <strong className="text-slate-900">{surveyTitle}</strong> ended early. Common reasons:
            </p>
          )}

          {completed ? (
            <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2">
              <Coins size={18} className="text-emerald-600" aria-hidden="true" />
              <span className="font-mono text-base font-bold text-emerald-800">+{coins} coins</span>
            </div>
          ) : (
            <ul className="mx-auto mt-4 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-600">
              {REASONS.map((r) => (
                <li key={r} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                  {r}
                </li>
              ))}
            </ul>
          )}

          <div className="my-6 border-t border-slate-100" />

          <p className="text-sm font-bold text-slate-900">Rate this survey</p>
          <p className="mt-1 text-xs text-slate-500">Help other members pick reliable studies.</p>
          <div className="mt-3 flex justify-center gap-1.5" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={stars === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setStars(stars === n ? 0 : n)}
                className={`text-3xl leading-none transition-transform hover:scale-110 ${
                  n <= stars ? "text-amber-400" : "text-slate-300"
                }`}
              >
                ★
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {stars ? `You rated ${stars} star${stars > 1 ? "s" : ""}` : "Optional — pick stars or skip"}
          </p>

          <button
            type="button"
            onClick={complete}
            disabled={loading}
            className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle size={18} className="mx-auto animate-spin" aria-hidden="true" />
            ) : (
              "Continue to surveys"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
