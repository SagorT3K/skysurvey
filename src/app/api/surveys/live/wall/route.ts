import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, clientIp, userAgent, isHeld, holdDurationLeft } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { assessSurveyEntry, flagUser } from "@/lib/fraud";
import { buildEntryUrl, getProvider } from "@/lib/providers";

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

  const body = (await req.json().catch(() => null)) as { provider?: string } | null;
  const providerKey = String(body?.provider || "cpx").trim().toLowerCase();
  const provider = getProvider(providerKey);
  if (!provider) {
    return NextResponse.json({ error: "Survey provider is not configured" }, { status: 404 });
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
    await flagUser(user.id, `Survey wall entry blocked: ${risk.flags.join(", ")}`);
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        event: "survey_blocked",
        detail: `provider=${provider.key} wall=1 flags=${risk.flags.join(",")}`,
        ip,
        userAgent: ua,
      },
    });
    return NextResponse.json({ error: risk.reason }, { status: 403 });
  }

  const survey =
    (await prisma.survey.findFirst({
      where: { provider: provider.key, externalId: "wall" },
    })) ??
    (await prisma.survey.create({
      data: {
        provider: provider.key,
        externalId: "wall",
        title: `${provider.label} Full Survey Wall`,
        category: provider.label,
        cpiCents: 0,
        loiMinutes: 10,
        country: "ALL",
        isActive: false,
      },
    }));

  const attempt = await prisma.surveyAttempt.create({
    data: {
      userId: user.id,
      surveyId: survey.id,
      cpiCents: 0,
      ip,
      userAgent: ua,
      riskFlags: risk.flags.join(","),
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: user.id,
      event: "survey_start",
      detail: `survey=${survey.id} tx=${attempt.txId} provider=${provider.key} wall=1`,
      ip,
      userAgent: ua,
    },
  });

  const redirect = buildEntryUrl(provider, {
    txId: attempt.txId,
    userId: user.id,
    surveyId: survey.id,
    externalId: "wall",
    country: user.country,
    ip,
  });

  return NextResponse.json({
    ok: true,
    redirect,
    txId: attempt.txId,
    attemptId: attempt.id,
    external: true,
  });
}
