import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, clientIp, userAgent, isHeld, holdDurationLeft } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { assessSurveyEntry, flagUser } from "@/lib/fraud";
import { buildEntryUrl, getProvider } from "@/lib/providers";
import { findLiveSurvey } from "@/lib/live-surveys";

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

  const body = (await req.json().catch(() => null)) as
    | { provider?: string; externalId?: string }
    | null;
  const providerKey = (body?.provider || "").trim().toLowerCase();
  const externalId = (body?.externalId || "").trim();
  if (!providerKey || !externalId) {
    return NextResponse.json({ error: "provider and externalId are required" }, { status: 400 });
  }

  const provider = getProvider(providerKey);
  if (!provider) {
    return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  }

  const ip = clientIp(req);
  const ua = userAgent(req);
  const config = await getConfig();

  const risk = await assessSurveyEntry({
    userId: user.id,
    ip,
    userAgent: ua,
    maxAccountsPerIp: config.max_accounts_per_ip,
  });
  if (risk.block) {
    await flagUser(user.id, `Survey entry blocked: ${risk.flags.join(", ")}`);
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        event: "survey_blocked",
        detail: `provider=${provider.key} ext=${externalId} flags=${risk.flags.join(",")}`,
        ip,
        userAgent: ua,
      },
    });
    return NextResponse.json({ error: risk.reason }, { status: 403 });
  }

  const live = await findLiveSurvey(provider, { userId: user.id, ip, userAgent: ua, externalId });

  const survey =
    (await prisma.survey.findFirst({
      where: { provider: provider.key, externalId },
    })) ??
    (await prisma.survey.create({
      data: {
        provider: provider.key,
        externalId,
        title: `${provider.label} Study #${externalId}`,
        cpiCents: live?.cpiCents ?? 0,
        loiMinutes: live?.loiMinutes ?? 10,
        country: "ALL",
        isActive: false,
      },
    }));

  const attempt = await prisma.surveyAttempt.create({
    data: {
      userId: user.id,
      surveyId: survey.id,
      cpiCents: live?.cpiCents ?? survey.cpiCents,
      ip,
      userAgent: ua,
      riskFlags: risk.flags.join(","),
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: user.id,
      event: "survey_start",
      detail: `survey=${survey.id} tx=${attempt.txId} provider=${provider.key} ext=${externalId}`,
      ip,
      userAgent: ua,
    },
  });

  const entry = live ? new URL(live.href) : null;
  entry?.searchParams.set("subid_1", attempt.txId);

  const embedUrl = /cpx-research\.com/i.test(provider.entryUrl)
    ? `${buildEntryUrl(provider, {
        txId: attempt.txId,
        userId: user.id,
        surveyId: survey.id,
        externalId,
        country: user.country,
        ip,
      })}&survey_id=${encodeURIComponent(externalId)}`
    : undefined;

  return NextResponse.json({
    ok: true,
    redirect: entry ? entry.toString() : embedUrl,
    embedUrl,
    txId: attempt.txId,
    attemptId: attempt.id,
    external: true,
    holdDays: config.hold_days,
  });
}
