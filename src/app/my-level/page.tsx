import { redirect } from "next/navigation";
import { TrendingDown, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isHeld } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { getWalletSummary } from "@/lib/ledger";
import { effectiveSharePercent, levelFromScore, levelProgress } from "@/lib/score";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import LevelsExplainer from "@/components/LevelsExplainer";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Trust Level",
};

const REASON_LABEL: Record<string, string> = {
  signup: "Welcome bonus",
  check_in: "Daily check-in",
  streak_bonus: "Active streak bonus",
  missed_check_in: "Missed check-in",
  survey_complete: "Survey completed",
  screenout: "Survey screenout",
  reversal: "Survey reversed by partner",
  hold: "Account hold",
  redemption: "Redeem request released",
  referral_first_redeem: "Referral — first paid redemption",
};

export default async function MyLevelPage() {
  const user = await getSessionUser();
  if (!user || user.role === "admin") redirect("/login");

  const config = await getConfig();
  const wallet = await getWalletSummary(user.id);
  const held = isHeld(user);
  const events = await prisma.scoreEvent.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const level = levelFromScore(user.score);
  const prog = levelProgress(user.score);
  const share = effectiveSharePercent(config.reward_share_percent, user.score);

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col bg-[#f7f8fa]">
      <AppHeader active="mylevel" balance={wallet.balance} />

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Trust level</h1>
          <p className="mt-1 text-sm text-slate-600">
            Your trust score controls your reward share percentage and cashout review priority.
          </p>
        </div>

        {/* Midnight Hero Card */}
        <div className="mt-6 rounded-2xl bg-[#0b1220] p-7 text-white shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Current standing
              </p>
              <div className="mt-1.5 flex items-baseline gap-3">
                <span className="font-mono text-4xl font-extrabold text-white">Lv {level}</span>
                <span className="font-mono text-base font-semibold text-sky-300">
                  {user.score} pts
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-right">
              <p className="text-[11px] font-medium text-slate-300">Survey share</p>
              <p className="font-mono text-xl font-extrabold text-emerald-400">{share}%</p>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex justify-between text-xs font-medium text-slate-300">
              <span>Level {prog.level} progress</span>
              <span className="font-mono tabular-nums">
                {held
                  ? "Paused while account is on hold"
                  : `${prog.remaining} pts to Level ${prog.level + 1}`}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                style={{ width: `${prog.pct}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-400">
              Base {config.reward_share_percent}% + {(level - 1) * 2}% level bonus
            </p>
          </div>
        </div>

        {/* How Levels Work */}
        <section className="card-fintech mt-6 rounded-2xl p-6">
          <h2 className="text-base font-bold text-slate-900">How levels work</h2>
          <div className="mt-4">
            <LevelsExplainer score={user.score} baseShare={config.reward_share_percent} />
          </div>
        </section>

        {/* Score Audit Trail */}
        <section className="mt-8">
          <h2 className="text-base font-bold text-slate-900">Score activity</h2>
          <p className="mt-0.5 text-xs text-slate-500">Every trust point earned or deducted.</p>
          <div className="card-fintech mt-3 overflow-hidden rounded-2xl">
            {events.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No score events yet — complete daily check-ins and surveys to build your score.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {events.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {REASON_LABEL[e.reason] ?? e.reason.replaceAll("_", " ")}
                      </p>
                      {e.detail && <p className="text-xs text-slate-500">{e.detail}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                          e.delta >= 0
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-1 ring-red-200"
                        }`}
                      >
                        {e.delta >= 0 ? (
                          <TrendingUp size={12} aria-hidden="true" />
                        ) : (
                          <TrendingDown size={12} aria-hidden="true" />
                        )}
                        {e.delta >= 0 ? "+" : ""}
                        {e.delta}
                      </span>
                      <span className="hidden w-32 text-right text-xs tabular-nums text-slate-400 sm:inline">
                        {new Date(e.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <AppFooter variant="app" />
    </main>
  );
}
