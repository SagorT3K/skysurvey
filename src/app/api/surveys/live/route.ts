import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, clientIp, userAgent, isHeld } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { coinsForPayout } from "@/lib/ledger";
import { effectiveSharePercent } from "@/lib/score";
import { demoSurveysAllowed, listProviders } from "@/lib/providers";
import { getLiveSurveys } from "@/lib/live-surveys";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export type SurveyOfferItem = {
  id: number | string;
  liveProvider?: string;
  liveId?: string;
  title: string;
  category: string;
  loiMinutes: number;
  coins: number;
  usd: number;
  coinsPerMin: number;
  top?: boolean;
  conversionRate?: number | null;
  avgStars?: number | null;
  ratingCount?: number;
  completedCount?: number;
};

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role === "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isHeld(user)) {
    return NextResponse.json({
      offers: [],
      wallProviders: [],
      held: true,
      cachedAt: Date.now(),
      canRefreshAt: Date.now(),
    });
  }

  const forceRefresh = req.nextUrl.searchParams.get("refresh") === "1";
  if (forceRefresh) {
    const rl = checkRateLimit(`live-refresh:${user.id}`, { limit: 12, windowMs: 5 * 60 * 1000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Refresh limit reached. Wait ${rl.retryAfterSec}s.` },
        { status: 429 },
      );
    }
  }

  const config = await getConfig();
  const share = effectiveSharePercent(config.reward_share_percent, user.score);
  const ip = clientIp(req);
  const ua = userAgent(req);

  const providers = listProviders();
  const liveProviders = providers.filter((p) => p.surveysUrl);

  const lists = await Promise.all(
    liveProviders.map((p) =>
      getLiveSurveys(p, { userId: user.id, ip, userAgent: ua }, { forceRefresh }),
    ),
  );

  const offers: SurveyOfferItem[] = [];
  let cachedAt = Date.now();
  let canRefreshAt = 0;
  const providerErrors: string[] = [];

  for (let i = 0; i < lists.length; i++) {
    const provider = liveProviders[i];
    const res = lists[i];
    cachedAt = Math.min(cachedAt, res.cachedAt);
    canRefreshAt = Math.max(canRefreshAt, res.canRefreshAt);
    if (res.error) providerErrors.push(`${provider.label}: ${res.error}`);

    for (const s of res.surveys) {
      const coins = coinsForPayout(s.cpiCents, share, config.coin_rate_cents);
      const usd = (coins * config.coin_rate_cents) / 100;
      const loi = Math.max(1, s.loiMinutes);
      offers.push({
        id: `live:${provider.key}:${s.externalId}`,
        liveProvider: provider.key,
        liveId: s.externalId,
        title: `${provider.label} Study #${s.externalId}`,
        category: s.surveyType || provider.label,
        loiMinutes: loi,
        coins,
        usd,
        coinsPerMin: Math.round((coins / loi) * 10) / 10,
        top: s.top,
        conversionRate: s.conversionRate,
        avgStars: s.ratingAvg,
        ratingCount: s.ratingCount,
      });
    }
  }

  // Include DB-backed surveys (either non-mock wall/sync rows or demo rows when allowed).
  const includeMock = demoSurveysAllowed();
  const [dbSurveys, completedAttempts, ratingsAgg, completedCounts] = await Promise.all([
    prisma.survey.findMany({
      where: {
        isActive: true,
        ...(includeMock ? {} : { provider: { not: "mock" } }),
        OR: [{ country: user.country }, { country: "ALL" }],
      },
      take: 24,
    }),
    prisma.surveyAttempt.findMany({
      where: { userId: user.id, status: "completed" },
      select: { surveyId: true },
    }),
    prisma.surveyRating.groupBy({
      by: ["surveyId"],
      _avg: { stars: true },
      _count: { _all: true },
    }),
    prisma.surveyRating.groupBy({
      by: ["surveyId"],
      where: { outcome: "completed" },
      _count: { _all: true },
    }),
  ]);

  const liveOfferCount = offers.length;
  const doneIds = new Set(completedAttempts.map((a) => a.surveyId));
  for (const s of dbSurveys) {
    if (doneIds.has(s.id)) continue;
    // Skip redundant wall card if live API offers are already flowing.
    if (liveOfferCount > 0 && s.provider !== "mock" && s.externalId === "") continue;

    const rating = ratingsAgg.find((r) => r.surveyId === s.id);
    const completedN = completedCounts.find((c) => c.surveyId === s.id)?._count._all ?? 0;
    const coins = coinsForPayout(s.cpiCents, share, config.coin_rate_cents);
    const loi = Math.max(1, s.loiMinutes);

    offers.push({
      id: s.id,
      title: s.title,
      category: s.category,
      loiMinutes: loi,
      coins,
      usd: (coins * config.coin_rate_cents) / 100,
      coinsPerMin: Math.round((coins / loi) * 10) / 10,
      avgStars: rating?._avg.stars ? Math.round(rating._avg.stars * 10) / 10 : null,
      ratingCount: rating?._count._all ?? 0,
      completedCount: completedN,
    });
  }

  return NextResponse.json({
    offers,
    wallProviders: providers.map((p) => ({ key: p.key, label: p.label })),
    demoMode: includeMock && providers.length === 0,
    cachedAt,
    canRefreshAt,
    error: providerErrors.length > 0 && offers.length === 0 ? providerErrors.join("; ") : undefined,
  });
}
