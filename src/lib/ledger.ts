import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { effectiveSharePercent, addScore } from "./score";
import { notify } from "./notify";
import { partnerName } from "./providers";

export type WalletSummary = {
  balance: number;
  withdrawable: number;
  pending: number;
};

export async function getWalletSummary(userId: number): Promise<WalletSummary> {
  const agg = await prisma.coinTransaction.aggregate({ where: { userId }, _sum: { coins: true } });
  const balance = agg._sum.coins ?? 0;
  const withdrawable = Math.max(0, balance);
  return { balance, withdrawable, pending: 0 };
}

export function coinsForPayout(payoutCents: number, rewardSharePercent: number, coinRateCents: number) {
  if (coinRateCents <= 0) return 0;
  return Math.max(0, Math.round((payoutCents * rewardSharePercent) / 100 / coinRateCents));
}

async function seenProviderTxn(provider: string, providerTxId: string) {
  if (!provider || !providerTxId) return null;
  return prisma.postbackTxn.findUnique({
    where: { provider_providerTxId: { provider, providerTxId } },
  });
}

export async function attemptForProviderTxn(provider: string, providerTxId: string) {
  const seen = await seenProviderTxn(provider, providerTxId);
  return seen?.attemptId ?? null;
}

function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}

function isSerializationFailure(error: unknown) {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2034";
}

async function runSerializableTx<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  const isPostgres = process.env.DATABASE_PROVIDER === "postgresql";
  const maxAttempts = isPostgres ? 3 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (isPostgres) {
        return await prisma.$transaction(fn, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      }
      return await prisma.$transaction(fn);
    } catch (error) {
      if (isPostgres && isSerializationFailure(error) && attempt < maxAttempts) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("Transaction retry limit exceeded");
}

export async function completeAttempt(opts: {
  attemptId: number;
  payoutCents?: number;
  rewardSharePercent: number;
  coinRateCents: number;
  source: string;
  provider?: string;
  providerTxId?: string;
}): Promise<{ ok: boolean; duplicate: boolean; coins: number; payoutCents: number; followOn: boolean }> {
  const attempt = await prisma.surveyAttempt.findUnique({ where: { id: opts.attemptId } });
  if (!attempt) return { ok: false, duplicate: false, coins: 0, payoutCents: 0, followOn: false };

  const provider = (opts.provider || "").trim();
  const providerTxId = (opts.providerTxId || "").trim();
  if (provider && providerTxId) {
    const seen = await seenProviderTxn(provider, providerTxId);
    if (seen) {
      return { ok: false, duplicate: true, coins: seen.coins, payoutCents: seen.payoutCents, followOn: false };
    }
  } else if (attempt.status !== "started") {
    return { ok: false, duplicate: true, coins: attempt.coinsCredited, payoutCents: attempt.cpiCents, followOn: false };
  }

  const followOn = attempt.status !== "started";
  const payoutCents = opts.payoutCents && opts.payoutCents > 0 ? opts.payoutCents : attempt.cpiCents;
  const attempter = await prisma.user.findUnique({
    where: { id: attempt.userId },
    select: { score: true },
  });
  const share = effectiveSharePercent(opts.rewardSharePercent, attempter?.score ?? 0);
  const coins = coinsForPayout(payoutCents, share, opts.coinRateCents);

  const survey = await prisma.survey.findUnique({
    where: { id: attempt.surveyId },
    select: { provider: true },
  });
  const partner = partnerName(survey?.provider ?? "");

  try {
    await prisma.$transaction(async (tx) => {
      let settledAttemptId = attempt.id;
      if (followOn) {
        const created = await tx.surveyAttempt.create({
          data: {
            userId: attempt.userId,
            surveyId: attempt.surveyId,
            cpiCents: payoutCents,
            status: "completed",
            completedAt: new Date(),
            coinsCredited: coins,
            ip: attempt.ip,
            userAgent: attempt.userAgent,
          },
        });
        settledAttemptId = created.id;
      } else {
        await tx.surveyAttempt.update({
          where: { id: attempt.id },
          data: { status: "completed", completedAt: new Date(), coinsCredited: coins, cpiCents: payoutCents },
        });
      }

      await tx.coinTransaction.create({
        data: {
          userId: attempt.userId,
          type: "survey",
          category: "survey",
          coins,
          description: `Earned from ${partner}`,
        },
      });

      if (provider && providerTxId) {
        await tx.postbackTxn.create({
          data: {
            provider,
            providerTxId,
            txId: attempt.txId,
            userId: attempt.userId,
            attemptId: settledAttemptId,
            payoutCents,
            coins,
          },
        });
      }
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const seen = await seenProviderTxn(provider, providerTxId);
      if (seen) {
        return { ok: false, duplicate: true, coins: seen.coins, payoutCents: seen.payoutCents, followOn: false };
      }
    }
    throw error;
  }

  await addScore({
    userId: attempt.userId,
    delta: 1,
    reason: "survey_complete",
    detail: `Survey #${attempt.surveyId} · ${opts.source}${followOn ? " · same wall session" : ""}`,
  });

  if (coins > 0) {
    await notify({
      userId: attempt.userId,
      type: "survey",
      title: `Earned +${coins} coins`,
      body: `Your ${partner} survey was validated and ${coins} coins were added to your balance.`,
    });
  } else {
    await notify({
      userId: attempt.userId,
      type: "survey",
      title: "Survey completed",
      body: "Your survey was validated, though this offer carried no reward from the research partner.",
    });
  }

  return { ok: true, duplicate: false, coins, payoutCents, followOn };
}

export async function creditCoins(opts: {
  userId: number;
  type: string;
  coins: number;
  description?: string;
  category?: string;
  holdDays?: number;
}) {
  const availableAt = opts.holdDays
    ? new Date(Date.now() + opts.holdDays * 24 * 60 * 60 * 1000)
    : new Date();
  return prisma.coinTransaction.create({
    data: {
      userId: opts.userId,
      type: opts.type,
      category: opts.category ?? "",
      coins: opts.coins,
      description: opts.description ?? "",
      availableAt,
    },
  });
}

export async function reverseAttempt(opts: {
  attemptId: number;
  source: string;
  note?: string;
}): Promise<{ ok: boolean; duplicate: boolean; coins: number }> {
  const attempt = await prisma.surveyAttempt.findUnique({ where: { id: opts.attemptId } });
  if (!attempt) return { ok: false, duplicate: false, coins: 0 };
  if (attempt.status === "reversed") return { ok: false, duplicate: true, coins: attempt.coinsCredited };
  if (attempt.status !== "completed") return { ok: false, duplicate: false, coins: 0 };

  const coins = attempt.coinsCredited;

  await prisma.$transaction([
    prisma.surveyAttempt.update({
      where: { id: attempt.id },
      data: { status: "reversed", reversedAt: new Date() },
    }),
    prisma.coinTransaction.create({
      data: {
        userId: attempt.userId,
        type: "reversal",
        category: "reconciliation",
        coins: -coins,
        description: opts.note || "Reward reversed — the research partner rejected the response",
      },
    }),
    prisma.activityLog.create({
      data: {
        userId: attempt.userId,
        event: "survey_reversal",
        detail: `attempt=${attempt.id} survey=${attempt.surveyId} coins=-${coins} source=${opts.source}`,
      },
    }),
  ]);

  await addScore({
    userId: attempt.userId,
    delta: -10,
    reason: "reversal",
    detail: `Survey #${attempt.surveyId} rejected by partner · ${opts.source}`,
  });

  await notify({
    userId: attempt.userId,
    type: "screenout",
    title: `${coins} coins reversed by partner`,
    body: `The research partner rejected a completed response, so ${coins} coins were deducted from your ledger.`,
  });

  return { ok: true, duplicate: false, coins };
}

/**
 * Atomically verifies withdrawable balance and deducts coins for a redemption request.
 * Prevents concurrent double-spend races via Serializable transactions on PostgreSQL.
 */
export async function redeemCoinsAtomic(opts: {
  userId: number;
  coins: number;
  amountCents: number;
  method: string;
  destination: string;
  ip: string;
  userAgent: string;
}): Promise<
  | { ok: true; redeemId: number; seq: number }
  | { ok: false; reason: "insufficient_balance"; withdrawable: number }
> {
  return runSerializableTx(async (tx) => {
    const agg = await tx.coinTransaction.aggregate({
      where: { userId: opts.userId },
      _sum: { coins: true },
    });
    const balance = agg._sum.coins ?? 0;
    const withdrawable = Math.max(0, balance);

    if (opts.coins > withdrawable) {
      return { ok: false as const, reason: "insufficient_balance" as const, withdrawable };
    }

    const seq = (await tx.redeemRequest.count({ where: { userId: opts.userId } })) + 1;

    const redeem = await tx.redeemRequest.create({
      data: {
        userId: opts.userId,
        coins: opts.coins,
        amountCents: opts.amountCents,
        destination: opts.destination,
        method: opts.method,
      },
    });

    await tx.coinTransaction.create({
      data: {
        userId: opts.userId,
        type: "redeem",
        category: "redeem",
        coins: -opts.coins,
        description: `Redeem request #${seq}`,
      },
    });

    await tx.activityLog.create({
      data: {
        userId: opts.userId,
        event: "redeem_request",
        detail: `redeem=${redeem.id} seq=${seq} method=${opts.method} coins=${opts.coins} to=${opts.destination}`,
        ip: opts.ip,
        userAgent: opts.userAgent,
      },
    });

    return { ok: true as const, redeemId: redeem.id, seq };
  });
}

/**
 * Atomically checks the 24-hour cooldown and claims daily check-in coins + trust streak.
 */
export async function claimDailyCheckInAtomic(opts: {
  userId: number;
  dailyCoins: number;
  ip: string;
  userAgent: string;
}): Promise<
  | { ok: true; coins: number; streak: number; score: number }
  | { ok: false; nextAt: Date }
> {
  const result = await runSerializableTx(async (tx) => {
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const recent = await tx.coinTransaction.findFirst({
      where: {
        userId: opts.userId,
        type: "bonus",
        category: "daily",
        createdAt: { gte: dayAgo },
      },
      orderBy: { createdAt: "desc" },
    });

    if (recent) {
      return { ok: false as const, nextAt: new Date(recent.createdAt.getTime() + 24 * 60 * 60 * 1000) };
    }

    const user = await tx.user.findUnique({
      where: { id: opts.userId },
      select: { score: true, checkStreak: true, lastCheckIn: true },
    });
    if (!user) throw new Error("User not found during daily check-in");

    if (user.lastCheckIn && user.lastCheckIn.getTime() >= dayAgo.getTime()) {
      return { ok: false as const, nextAt: new Date(user.lastCheckIn.getTime() + 24 * 60 * 60 * 1000) };
    }

    await tx.coinTransaction.create({
      data: {
        userId: opts.userId,
        type: "bonus",
        category: "daily",
        coins: opts.dailyCoins,
        description: "Daily check-in reward",
      },
    });

    const dayMs = 24 * 60 * 60 * 1000;
    const utcDayOf = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    let streak = 1;
    let nextScore = user.score;
    const scoreEvents: { delta: number; reason: string; detail: string }[] = [];

    if (user.lastCheckIn) {
      const gapDays = Math.round((utcDayOf(now) - utcDayOf(user.lastCheckIn)) / dayMs);
      if (gapDays <= 1) {
        streak = user.checkStreak + 1;
      } else {
        streak = 1;
        const missed = gapDays - 1;
        nextScore = Math.max(0, nextScore - missed);
        scoreEvents.push({
          delta: -missed,
          reason: "missed_check_in",
          detail: `${missed} day(s) without a check-in`,
        });
      }
    }

    nextScore = Math.max(0, nextScore + 2);
    scoreEvents.push({ delta: 2, reason: "check_in", detail: `streak ${streak}` });

    if (streak > 0 && streak % 7 === 0) {
      nextScore = Math.max(0, nextScore + 10);
      scoreEvents.push({
        delta: 10,
        reason: "streak_bonus",
        detail: `${streak}-day active streak`,
      });
    }

    for (const ev of scoreEvents) {
      await tx.scoreEvent.create({
        data: { userId: opts.userId, delta: ev.delta, reason: ev.reason, detail: ev.detail },
      });
    }

    await tx.user.update({
      where: { id: opts.userId },
      data: { checkStreak: streak, lastCheckIn: now, score: nextScore },
    });

    await tx.activityLog.create({
      data: {
        userId: opts.userId,
        event: "daily_checkin",
        detail: `coins=${opts.dailyCoins} streak=${streak}`,
        ip: opts.ip,
        userAgent: opts.userAgent,
      },
    });

    return { ok: true as const, coins: opts.dailyCoins, streak, score: nextScore };
  });

  return result;
}
