import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getConfig, setConfig } from "@/lib/config";

const NUMERIC_BOUNDS: Record<string, { min: number; max: number }> = {
  coin_rate_cents: { min: 1, max: 100 },
  min_cashout_coins: { min: 100, max: 100000 },
  reward_share_percent: { min: 1, max: 100 },
  signup_bonus_coins: { min: 0, max: 10000 },
  referral_bonus_coins: { min: 0, max: 10000 },
  daily_bonus_coins: { min: 0, max: 5000 },
  max_accounts_per_ip: { min: 0, max: 100 },
};

const ALLOWED_KEYS = ["site_name", ...Object.keys(NUMERIC_BOUNDS)];

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await getConfig());
}

export async function PUT(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Config entries object required" }, { status: 400 });
  }

  const entries: Record<string, string> = {};
  for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
    if (!ALLOWED_KEYS.includes(k)) continue;
    const value = String(v).trim();
    if (k === "site_name") {
      if (!value || value.length > 40) {
        return NextResponse.json(
          { error: "Site name must be between 1 and 40 characters" },
          { status: 400 },
        );
      }
      entries[k] = value;
      continue;
    }

    const n = Number(value);
    const bounds = NUMERIC_BOUNDS[k];
    if (!Number.isInteger(n) || n < bounds.min || n > bounds.max) {
      return NextResponse.json(
        { error: `${k} must be an integer between ${bounds.min} and ${bounds.max}` },
        { status: 400 },
      );
    }
    entries[k] = String(n);
  }

  await setConfig(entries);
  return NextResponse.json({ ok: true, config: await getConfig() });
}
