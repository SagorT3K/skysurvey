import { NextResponse } from "next/server";
import { getSessionUser, clientIp, userAgent, isHeld, holdDurationLeft } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { claimDailyCheckInAtomic } from "@/lib/ledger";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role === "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isHeld(user)) {
    return NextResponse.json(
      { error: `Sorry, you can't earn right now. Your account has been held for ${holdDurationLeft(user)}.` },
      { status: 403 },
    );
  }

  const rl = checkRateLimit(`daily:user:${user.id}`, { limit: 10, windowMs: 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Please wait a moment before trying again." }, { status: 429 });
  }

  const config = await getConfig();
  if (config.daily_bonus_coins <= 0) {
    return NextResponse.json({ error: "Daily check-in is currently disabled" }, { status: 400 });
  }

  const res = await claimDailyCheckInAtomic({
    userId: user.id,
    dailyCoins: config.daily_bonus_coins,
    ip: clientIp(req),
    userAgent: userAgent(req),
  });

  if (!res.ok) {
    return NextResponse.json(
      {
        error: `Already checked in — next claim available at ${res.nextAt.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        })}.`,
        nextAt: res.nextAt.toISOString(),
      },
      { status: 409 },
    );
  }

  return NextResponse.json({
    ok: true,
    coins: res.coins,
    streak: res.streak,
    score: res.score,
  });
}
