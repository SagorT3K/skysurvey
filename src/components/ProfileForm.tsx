"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, Save, TriangleAlert } from "lucide-react";
import { DEMOGRAPHIC_FIELDS } from "@/lib/demographics";

type Options = Record<string, string[]>;

export default function ProfileForm({
  initial,
  options,
  disabled,
}: {
  initial: Record<string, string>;
  options: Options;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  function set(key: string, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setMsg({ ok: false, text: data.error || "Could not save profile" });
        return;
      }
      setMsg({ ok: true, text: "Profile updated." });
      router.refresh();
    } catch {
      setLoading(false);
      setMsg({ ok: false, text: "Network error — please try again." });
    }
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50 disabled:text-slate-500";

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Display name</span>
          <input
            type="text"
            disabled={disabled}
            value={values.username ?? ""}
            onChange={(e) => set("username", e.target.value)}
            className={inputCls}
            placeholder="How you appear on leaderboards"
            maxLength={40}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">State / region</span>
          <input
            type="text"
            disabled={disabled}
            value={values.state ?? ""}
            onChange={(e) => set("state", e.target.value)}
            className={inputCls}
            placeholder="e.g. California"
            maxLength={60}
          />
        </label>
        {DEMOGRAPHIC_FIELDS.map(({ key, label, hint }) => (
          <label key={key} className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
            <select
              disabled={disabled}
              value={values[key] ?? ""}
              onChange={(e) => set(key, e.target.value)}
              className={inputCls}
            >
              {(options[key] ?? [""]).map((opt) => (
                <option key={opt} value={opt}>
                  {opt || "Select…"}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-slate-500">{hint}</span>
          </label>
        ))}
      </div>

      {msg && (
        <div
          role={msg.ok ? "status" : "alert"}
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
            msg.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg.ok ? (
            <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          ) : (
            <TriangleAlert size={16} className="shrink-0" aria-hidden="true" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || disabled}
        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
      >
        {loading ? (
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        ) : (
          <Save size={16} aria-hidden="true" />
        )}
        Save profile
      </button>
    </form>
  );
}
