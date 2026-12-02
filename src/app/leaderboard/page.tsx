import Link from "next/link";
import { redirect } from "next/navigation";
import { Coins, Crown, Medal, Trophy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { levelFromScore } from "@/lib/score";
import { getWalletSummary } from "@/lib/ledger";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Leaderboard",
};

const MEDAL_STYLE = [
  "bg-amber-50 text-amber-600 ring-1 ring-amber-200",
  "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
  "bg-orange-50 text-orange-600 ring-1 ring-orange-200",
];

function getPeriods(now: Date) {
  return [
    { id: "all", label: "All time", since: null as Date | null },
    { id: "month", label: "Last 30 days", since: new Date(now.getTime() - 30 * 864e5) },
    { id: "week", label: "Past 7 days", since: new Date(now.getTime() - 7 * 864e5) },
    {
      id: "today",
      label: "Today",
      since: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())),
    },
  ];
}

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || user.role === "admin") redirect("/login");
  const { period: board = "all" } = await searchParams;
  const periods = getPeriods(new Date());
  const period = periods.find((p) => p.id === board) ?? periods[0];

  const wallet = await getWalletSummary(user.id);

  // Exclude admin accounts and redeem_refund credits so rankings reflect true member earnings.
  const activeMembers = await prisma.user.findMany({
    where: { role: "user", isActive: true },
    select: { id: true, username: true, score: true },
  });
  const memberMap = new Map(activeMembers.map((m) => [m.id, m]));

  const rawAgg = await prisma.coinTransaction.groupBy({
    by: ["userId"],
    where: {
      coins: { gt: 0 },
      category: { not: "redeem_refund" },
      ...(period.since ? { createdAt: { gte: period.since } } : {}),
    },
    _sum: { coins: true },
    orderBy: { _sum: { coins: "desc" } },
  });

  const ranked = rawAgg.filter((r) => memberMap.has(r.userId));
  const top = ranked.slice(0, 10);

  const myIdx = ranked.findIndex((b) => b.userId === user.id);
  const myRank = myIdx >= 0 ? myIdx + 1 : null;
  const myEntry = myIdx >= 0 ? ranked[myIdx] : null;

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col bg-[#f7f8fa]">
      <AppHeader active="leaderboard" balance={wallet.balance} />

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <div className="text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
            <Trophy size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Top earners by coins credited — {period.label.toLowerCase()}.
          </p>
        </div>

        {/* Period Tabs */}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {periods.map((p) => (
            <Link
              key={p.id}
              href={p.id === "all" ? "/leaderboard" : `/leaderboard?period=${p.id}`}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                period.id === p.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>

        {/* Ranked List */}
        <div className="card-fintech mt-6 overflow-hidden rounded-2xl">
          {top.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">
              No coins earned in this period yet — complete a survey to claim #1.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {top.map((b, i) => {
                const member = memberMap.get(b.userId);
                const isMe = b.userId === user.id;
                const displayName = isMe ? "You" : member?.username || "Member";
                return (
                  <div
                    key={b.userId}
                    className={`flex items-center gap-3 px-5 py-4 ${
                      isMe ? "bg-brand-50/70" : "bg-white"
                    }`}
                  >
                    <span className="flex w-9 justify-center">
                      {i < 3 ? (
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${MEDAL_STYLE[i]}`}
                        >
                          <Medal size={16} aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="font-mono text-sm font-bold text-slate-400">
                          {i + 1}
                        </span>
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-slate-900">{displayName}</span>
                      <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        Lv {levelFromScore(member?.score ?? 100)}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold tabular-nums text-emerald-700">
                      <Coins size={15} className="text-emerald-600" aria-hidden="true" />
                      {(b._sum.coins ?? 0).toLocaleString("en-US")}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {myRank !== null && myRank > 10 && (
            <div className="flex items-center gap-3 border-t-2 border-brand-200 bg-brand-50/70 px-5 py-4">
              <span className="w-9 text-center font-mono text-sm font-bold text-brand-700">
                #{myRank}
              </span>
              <div className="flex-1">
                <span className="font-bold text-slate-900">You</span>
                <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                  Lv {levelFromScore(user.score)}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold tabular-nums text-emerald-700">
                <Coins size={15} className="text-emerald-600" aria-hidden="true" />
                {(myEntry?._sum.coins ?? 0).toLocaleString("en-US")}
              </span>
            </div>
          )}

          {myRank === null && (
            <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-center text-xs text-slate-500">
              Complete a survey or daily check-in to appear on the {period.label.toLowerCase()} board.
            </div>
          )}
        </div>

        {myRank !== null && myRank <= 10 && (
          <p className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-slate-700">
            <Crown size={16} className="text-amber-500" aria-hidden="true" />
            You&apos;re ranked <strong className="font-mono">#{myRank}</strong> {period.label.toLowerCase()}.
          </p>
        )}
      </div>

      <AppFooter variant="app" />
    </main>
  );
}
