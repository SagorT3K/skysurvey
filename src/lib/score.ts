import { prisma } from "./prisma";
import { notify } from "./notify";

export const LEVEL_STEP = 100;
export const LEVEL_SHARE_BONUS = 2;

export type LevelTier = {
  level: number;
  minScore: number;
  bonusPercent: number;
  label: string;
};

export const LEVEL_TIERS: LevelTier[] = [
  { level: 1, minScore: 100, bonusPercent: 0, label: "Starter" },
  { level: 2, minScore: 200, bonusPercent: 2, label: "Verified" },
  { level: 3, minScore: 300, bonusPercent: 4, label: "Trusted" },
  { level: 4, minScore: 400, bonusPercent: 6, label: "Pro" },
  { level: 5, minScore: 500, bonusPercent: 8, label: "Elite" },
];

export function levelFromScore(score: number): number {
  return Math.max(1, Math.floor(score / LEVEL_STEP));
}

export function effectiveSharePercent(baseShare: number, score: number): number {
  const level = levelFromScore(score);
  return baseShare + (level - 1) * LEVEL_SHARE_BONUS;
}

export function levelProgress(score: number) {
  const level = levelFromScore(score);
  const floorScore = level * LEVEL_STEP;
  const into = Math.max(0, score - floorScore);
  const pct = Math.min(100, Math.max(0, Math.round((into / LEVEL_STEP) * 100)));
  return {
    level,
    into,
    needed: LEVEL_STEP,
    remaining: Math.max(0, LEVEL_STEP - into),
    pct,
  };
}

/**
 * Applies a score delta (clamped >= 0), writes a ScoreEvent audit row,
 * and sends a notification if the member's level changed.
 */
export async function addScore(opts: {
  userId: number;
  delta: number;
  reason: string;
  detail?: string;
}): Promise<{ score: number; level: number; prevLevel: number; leveledUp: boolean; dropped: boolean }> {
  const user = await prisma.user.findUnique({
    where: { id: opts.userId },
    select: { score: true },
  });
  if (!user) return { score: 0, level: 1, prevLevel: 1, leveledUp: false, dropped: false };

  const prevLevel = levelFromScore(user.score);
  const score = Math.max(0, user.score + opts.delta);

  await prisma.$transaction([
    prisma.user.update({ where: { id: opts.userId }, data: { score } }),
    prisma.scoreEvent.create({
      data: {
        userId: opts.userId,
        delta: opts.delta,
        reason: opts.reason,
        detail: opts.detail ?? "",
      },
    }),
  ]);

  const level = levelFromScore(score);
  const leveledUp = level > prevLevel;
  const dropped = level < prevLevel;

  if (leveledUp) {
    await notify({
      userId: opts.userId,
      type: "level",
      title: `Level ${level} unlocked`,
      body: `You reached ${score} trust points — your survey reward share is now +${(level - 1) * LEVEL_SHARE_BONUS}% higher.`,
    });
  } else if (dropped) {
    await notify({
      userId: opts.userId,
      type: "level",
      title: `Trust level adjusted to Level ${level}`,
      body: `Your trust score is now ${score} points. Complete surveys and daily check-ins to climb back up.`,
    });
  }

  return { score, level, prevLevel, leveledUp, dropped };
}
