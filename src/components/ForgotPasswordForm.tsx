"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, TriangleAlert } from "lucide-react";
import TurnstileWidget from "@/components/TurnstileWidget";
import { SUPPORT_EMAIL } from "@/lib/site";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        if (data.step === "code") setStep("code");
        return;
      }
      setStep("code");
      setCooldown(60);
      setInfo(
        `If an account exists for ${email}, a 6-digit code is on its way. It expires in ${
          data.expiresInMinutes ?? 15
        } minutes.`,
      );
    } catch {
      setLoading(false);
      setError("Network error — please try again.");
    }
  }

  async function resend() {
    if (cooldown > 0) return;
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, isResend: true }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setError(data.error || "Could not send a new code");
        return;
      }
      setCooldown(60);
      setInfo("A fresh code is on its way. The older code no longer works.");
    } catch {
      setLoading(false);
      setError("Network error — please try again.");
    }
  }

  async function submitNewPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, password }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      router.push(data.role === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      setError("Network error — please try again.");
    }
  }

  if (step === "email") {
    return (
      <form onSubmit={requestCode} className="mt-6 space-y-4">
        <div>
          <label htmlFor="reset-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Account email
          </label>
          <input
            id="reset-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            placeholder="you@example.com"
          />
        </div>

        <TurnstileWidget onToken={setTurnstileToken} />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              Sending code…
            </>
          ) : (
            "Send reset code"
          )}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submitNewPassword} className="mt-6 space-y-4">
      <p className="text-sm text-slate-600">
        Enter the code sent to <strong className="text-slate-900">{email}</strong> and pick a new password.
      </p>
      <div>
        <label htmlFor="reset-code" className="mb-1.5 block text-sm font-semibold text-slate-700">
          Reset code
        </label>
        <input
          id="reset-code"
          required
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-center font-mono text-2xl font-bold tracking-[0.45em] text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          placeholder="000000"
        />
      </div>
      <div>
        <label htmlFor="reset-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
          New password
        </label>
        <div className="relative">
          <input
            id="reset-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            placeholder="Minimum 8 characters"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-slate-700"
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {info && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
          {info}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
      >
        {loading ? (
          <>
            <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
            Updating password…
          </>
        ) : (
          "Set new password & sign in"
        )}
      </button>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <p className="text-xs text-slate-500">
          Code not arrived? Check spam, then request a new code.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resend}
            disabled={loading || cooldown > 0}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setCode("");
              setPassword("");
              setError("");
              setInfo("");
            }}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-600 hover:underline"
          >
            Change email
          </button>
        </div>
        <p className="mt-2.5 text-xs text-slate-500">
          Need help?{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-brand-600 hover:underline">
            {SUPPORT_EMAIL}
          </a>
        </p>
      </div>
    </form>
  );
}
