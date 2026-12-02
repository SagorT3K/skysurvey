"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "skysurvey.cookie_consent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(CONSENT_KEY)) {
        const frame = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(frame);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  if (!visible) return null;

  function choose(value: "essential" | "all") {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // ignore
    }
    setVisible(false);
  }

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed inset-x-0 bottom-4 z-50 mx-auto max-w-4xl px-4"
    >
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg sm:flex-row sm:items-center">
        <p className="text-xs leading-relaxed text-slate-600">
          We use essential session cookies to keep your account secure and remember your preferences.{" "}
          <Link href="/cookies" className="font-semibold text-brand-600 hover:underline">
            Cookie policy
          </Link>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => choose("essential")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
