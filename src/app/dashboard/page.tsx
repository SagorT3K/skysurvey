import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CircleCheckBig, ShieldAlert, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isHeld, holdDurationLeft } from "@/lib/auth";
import { effectiveSharePercent, levelProgress } from "@/lib/score";
import { getConfig } from "@/lib/config";
import { getWalletSummary } from "@/lib/ledger";
import { hoursAgoDate } from "@/lib/time";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import DailyCheckIn from "@/components/DailyCheckIn";
import SurveyBoard from "@/components/SurveyBoard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user || user.role === "admin") redirect("/login");

  const config = await getConfig();
  const wallet = await getWalletSummary(user.id);
  const held = isHeld(user);
  const holdLeft = holdDurationLeft(user);

  const dayAgo = hoursAgoDate(24);
  const [lastDaily, redeemedAgg, pendingCount] = await Promise.all([
    prisma.coinTransaction.findFirst({
      where: { userId: user.id, type: "bonus", category: "daily", createdAt: { gte: dayAgo } },
      select: { id: true },
    }),
    prisma.redeemRequest.aggregate({
      where: { userId: user.id, status: "paid" },
      _sum: { coins: true },
    }),
    prisma.redeemRequest.count({
      where: { userId: user.id, status: { in: ["pending", "approved"] } },
    }),
  ]);

  const redeemedCoins = redeemedAgg._sum.coins ?? 0;
  const minCashout = config.min_cashout_coins;
  const goalPct = Math.min(100, Math.round((wallet.withdrawable / Math.max(1, minCashout)) * 100));
  const coinsNeeded = Math.max(0, minCashout - wallet.withdrawable);
  const share = effectiveSharePercent(config.reward_share_percent, user.score);
  const prog = levelProgress(user.score);
  const usdBalance = ((wallet.balance * config.coin_rate_cents) / 100).toFixed(2);
  const minCashoutUsd = ((minCashout * config.coin_rate_cents) / 100).toFixed(2);

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col bg-[#f7f8fa]">
      <AppHeader active="surveys" balance={wallet.balance} />

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {held && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
            <ShieldAlert size={20} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <p className="font-bold">Account hold active ({holdLeft} remaining)</p>
              <p className="mt-1 text-sm text-red-700">
                Earning and redemptions are paused while our team reviews activity on this account
                {user.holdReason ? ` (${user.holdReason})` : ""}.
              </p>
            </div>
          </div>
        )}

        {/* Top Summary Grid: Midnight Slate Cashout Goal Hero + Daily Check-In */}
        <section className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
          <div className="relative overflow-hidden rounded-2xl bg-[#0b1220] p-6 text-white shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Welcome back, {user.username || "member"}
                </p>
                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-4xl font-extrabold tabular-nums text-white">
                    {wallet.balance.toLocaleString("en-US")}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">
                    coins (${usdBalance})
                  </span>
                </div>
              </div>

              <Link
                href="/my-level"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-sky-200 transition hover:bg-white/15"
              >
                <TrendingUp size={13} aria-hidden="true" />
                Lv {prog.level} · {share}% share
              </Link>
            </div>

            {/* Cashout Goal Progress */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs font-medium text-slate-300">
                <span>
                  {coinsNeeded === 0
                    ? `Ready for $${minCashoutUsd} gift card cashout`
                    : `${coinsNeeded.toLocaleString("en-US")} coins to $${minCashoutUsd} cashout`}
                </span>
                <span className="font-mono tabular-nums text-emerald-300">{goalPct}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
            </div>

            {/* Bottom Footer Row */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CircleCheckBig size={14} className="text-emerald-400" aria-hidden="true" />
                  Redeemed:{" "}
                  <strong className="font-mono text-white">
                    {redeemedCoins.toLocaleString("en-US")}
                  </strong>
                </span>
                {pendingCount > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-200">
                    {pendingCount} pending payout{pendingCount > 1 ? "s" : ""}
                  </span>
                )}
              </div>

              <Link
                href="/rewards"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-500"
              >
                Redeem coins
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <DailyCheckIn
            available={!lastDaily && !held}
            coins={config.daily_bonus_coins}
            streak={user.checkStreak}
          />
        </section>

        {/* Live Survey Board */}
        <div className="mt-9">
          <SurveyBoard held={held} userCountry={user.country} />
        </div>
      </div>

      <AppFooter variant="app" />
    </main>
  );
}
