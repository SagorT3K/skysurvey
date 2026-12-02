import { NextResponse } from "next/server";
import { getSessionUser, clientIp, userAgent, isHeld, holdDurationLeft } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { redeemCoinsAtomic } from "@/lib/ledger";
import { checkRateLimit } from "@/lib/rate-limit";
import { REDEEM_METHOD_IDS, REDEEM_AMOUNT_CENTS } from "@/lib/redeem";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role === "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isHeld(user)) {
    return NextResponse.json(
      { error: `Sorry, you can't redeem right now. Your account has been held for ${holdDurationLeft(user)}.` },
      { status: 403 },
    );
  }

  if (user.isFlagged) {
    return NextResponse.json(
      { error: "Your account is under review. Contact support before requesting a payout." },
      { status: 403 },
    );
  }

  const rl = checkRateLimit(`redeem:user:${user.id}`, { limit: 6, windowMs: 10 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many redemption attempts. Wait ${rl.retryAfterSec}s.` },
      { status: 429 },
    );
  }

  const body = await req.json().catch(() => null);
  const amountCents = Number(body?.amountCents);
  const method = String(body?.method || "").trim();

  if (!REDEEM_AMOUNT_CENTS.includes(amountCents as (typeof REDEEM_AMOUNT_CENTS)[number])) {
    return NextResponse.json({ error: "Choose a $5, $10, or $15 payout" }, { status: 400 });
  }
  if (method === "paypal" || method.startsWith("crypto_")) {
    return NextResponse.json({ error: "This payout method is no longer available" }, { status: 400 });
  }
  if (!REDEEM_METHOD_IDS.has(method)) {
    return NextResponse.json({ error: "Choose a gift card brand" }, { status: 400 });
  }

  const config = await getConfig();
  const coins = amountCents / config.coin_rate_cents;
  if (!Number.isInteger(coins) || coins < config.min_cashout_coins) {
    return NextResponse.json(
      { error: `Minimum cashout is ${config.min_cashout_coins} coins` },
      { status: 400 },
    );
  }

  const result = await redeemCoinsAtomic({
    userId: user.id,
    coins,
    amountCents,
    method,
    destination: user.email,
    ip: clientIp(req),
    userAgent: userAgent(req),
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: `You only have ${result.withdrawable} withdrawable coins available.` },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true, redeemId: result.redeemId, seq: result.seq });
}
