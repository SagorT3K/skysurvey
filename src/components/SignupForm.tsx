"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import Logo from "@/components/Logo";
import TurnstileWidget from "@/components/TurnstileWidget";
import { SUPPORTED_COUNTRIES } from "@/lib/countries";

function passwordStrength(pw: string): { label: string; score: number; color: string } {
  if (!pw) return { label: "", score: 0, color: "bg-slate-200" };
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++;
  if (s <= 1) return { label: "Weak", score: 1, color: "bg-red-500" };
  if (s === 2) return { label: "Fair", score: 2, color: "bg-amber-500" };
  if (s === 3) return { label: "Good", score: 3, color: "bg-brand-500" };
  return { label: "Strong", score: 4, color: "bg-emerald-600" };
}

export default function SignupForm({ signupBonus }: { signupBonus: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    country: "US",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [step, setStep] = useState<"details" | "code">("details");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    const ref = params.get("ref") || "";
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, ref, turnstileToken }),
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
      setInfo(`We sent a 6-digit code to ${form.email}. Enter it below to verify.`);
    } catch {
      setLoading(false);
      setError("Network error — please try again.");
    }
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, code }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setError(data.error || "Verification failed");
        return;
      }
      router.push("/dashboard");
      router.refresh();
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
      const res = await fetch("/api/auth/signup/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) {
        setError(data.error || "Could not resend the code");
        return;
      }
      setCooldown(60);
      setInfo(`A fresh code was sent to ${form.email}.`);
    } catch {
      setLoading(false);
      setError("Network error — please try again.");
    }
  }

  const strength = passwordStrength(form.password);

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col items-center justify-center bg-grid-fintech px-4 py-12">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Logo href="/" />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Home
        </Link>
      </div>

      <div className="card-fintech w-full max-w-md rounded-2xl p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {step === "details" ? "Create your free account" : "Confirm your email"}
        </h1>
        {signupBonus > 0 ? (
          <p className="mt-1 text-sm text-slate-600">
            Get <strong className="font-semibold text-emerald-700">{signupBonus.toLocaleString("en-US")} welcome coins</strong> once verified.
          </p>
        ) : (
          <p className="mt-1 text-sm text-slate-600">
            Free to join — start earning with verified paid surveys.
          </p>
        )}

        {params.get("ref") && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            <BadgeCheck size={15} aria-hidden="true" />
            Referral invite applied
          </p>
        )}

        {step === "details" ? (
          <form onSubmit={submitDetails} className="mt-6 space-y-4">
            <div>
              <label htmlFor="signup-username" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Display name
              </label>
              <input
                id="signup-username"
                required
                maxLength={40}
                value={form.username}
                onChange={(e) => set("username", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                placeholder="Alex M."
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Email address
              </label>
              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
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
              {form.password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="grid flex-1 grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className={`h-1 rounded-full ${
                          n <= strength.score ? strength.color : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{strength.label}</span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="signup-country" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Country of residence
              </label>
              <select
                id="signup-country"
                required
                value={form.country}
                onChange={(e) => set("country", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Must match your current IP location to qualify for surveys.
              </p>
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
            {info && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                  Sending verification code…
                </>
              ) : (
                "Continue"
              )}
            </button>

            <p className="text-center text-xs leading-relaxed text-slate-500">
              By creating an account you agree to our{" "}
              <Link href="/terms" className="underline hover:text-slate-800">Terms</Link> and{" "}
              <Link href="/privacy" className="underline hover:text-slate-800">Privacy Policy</Link>.
            </p>
          </form>
        ) : (
          <form onSubmit={submitCode} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">
              Enter the 6-digit code sent to <strong className="text-slate-900">{form.email}</strong> (expires in 15 minutes).
            </p>

            <div>
              <label htmlFor="signup-code" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Verification code
              </label>
              <input
                id="signup-code"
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
              disabled={loading || code.length !== 6}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                  Verifying…
                </>
              ) : (
                "Verify & create account"
              )}
            </button>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Didn&apos;t receive the code? Check spam or resend.</p>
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
                    setStep("details");
                    setError("");
                    setInfo("");
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-600 hover:underline"
                >
                  Change email
                </button>
              </div>
            </div>
          </form>
        )}

        <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
