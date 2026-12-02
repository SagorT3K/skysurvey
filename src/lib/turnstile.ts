/**
 * Cloudflare Turnstile server verification.
 * Skips gracefully when TURNSTILE_SECRET_KEY is not configured (e.g. local dev / CI).
 */

export function turnstileEnabled(): boolean {
  return Boolean(
    (process.env.TURNSTILE_SECRET_KEY || "").trim() &&
      (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "").trim(),
  );
}

export async function verifyTurnstile(
  token: string,
  ip: string,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secret = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  const siteKey = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "").trim();

  if (!secret || !siteKey) {
    return { ok: true, skipped: true };
  }

  const trimmed = (token || "").trim();
  if (!trimmed) {
    return { ok: false, error: "Please complete the human verification check." };
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", trimmed);
    if (ip && ip !== "local") form.set("remoteip", ip);

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (!res.ok) {
      return { ok: false, error: "Verification service unavailable. Please try again." };
    }

    const data = (await res.json().catch(() => null)) as { success?: boolean } | null;
    if (!data?.success) {
      return { ok: false, error: "Human verification failed. Please retry." };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Verification check timed out. Please try again." };
  }
}
