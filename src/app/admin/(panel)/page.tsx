import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getConfig } from "@/lib/config";
import { hoursAgoDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const dayAgo = hoursAgoDate(24);
  const config = await getConfig();

  const [
    totalUsers,
    newUsers,
    attemptsToday,
    completesToday,
    completedAgg,
    coinsAgg,
    pendingRedeems,
    flaggedCount,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "user" } }),
    prisma.user.count({ where: { role: "user", createdAt: { gte: dayAgo } } }),
    prisma.surveyAttempt.count({ where: { startedAt: { gte: dayAgo } } }),
    prisma.surveyAttempt.count({ where: { status: "completed", completedAt: { gte: dayAgo } } }),
    prisma.surveyAttempt.aggregate({
      where: { status: "completed" },
      _sum: { cpiCents: true },
      _count: true,
    }),
    prisma.coinTransaction.aggregate({ _sum: { coins: true } }),
    prisma.redeemRequest.findMany({
      where: { status: { in: ["pending", "approved"] } },
      select: { coins: true, amountCents: true },
    }),
    prisma.user.count({ where: { role: "user", isFlagged: true } }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 14,
      include: { user: { select: { email: true } } },
    }),
  ]);

  const revenueUsd = ((completedAgg._sum.cpiCents ?? 0) / 100).toFixed(2);
  const netLiabilityCoins = coinsAgg._sum.coins ?? 0;
  const liabilityUsd = ((netLiabilityCoins * config.coin_rate_cents) / 100).toFixed(2);
  const pendingCoins = pendingRedeems.reduce((s, r) => s + r.coins, 0);
  const pendingUsd = (pendingRedeems.reduce((s, r) => s + r.amountCents, 0) / 100).toFixed(2);

  const cards = [
    { label: "Total members", value: totalUsers.toLocaleString(), sub: `+${newUsers} in 24h` },
    { label: "Survey starts (24h)", value: attemptsToday.toLocaleString(), sub: `${completesToday} completed` },
    { label: "Gross partner revenue", value: `$${revenueUsd}`, sub: `${completedAgg._count} completions` },
    { label: "Net coin liability", value: netLiabilityCoins.toLocaleString(), sub: `$${liabilityUsd} outstanding` },
    { label: "Pending redeems", value: pendingRedeems.length.toLocaleString(), sub: `$${pendingUsd} (${pendingCoins.toLocaleString()} coins)` },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Admin overview</h1>
          <p className="mt-1 text-sm text-slate-500">Platform metrics and recent operations.</p>
        </div>
        {flaggedCount > 0 && (
          <Link
            href="/admin/users"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            {flaggedCount} flagged account{flaggedCount === 1 ? "" : "s"}
          </Link>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card-fintech rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{c.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
              {c.value}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{c.sub}</p>
          </div>
        ))}
      </div>

      {pendingRedeems.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>
            <strong>{pendingRedeems.length}</strong> redemption request(s) awaiting payout review (${pendingUsd}).
          </span>
          <Link href="/admin/redeems" className="font-bold text-amber-900 underline">
            Review queue →
          </Link>
        </div>
      )}

      <h2 className="mt-8 text-base font-bold text-slate-900">Recent activity log</h2>
      <div className="card-fintech mt-3 overflow-x-auto rounded-2xl">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">Event</th>
              <th className="px-5 py-3">Account</th>
              <th className="px-5 py-3">Detail</th>
              <th className="px-5 py-3">IP</th>
              <th className="px-5 py-3 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {recentActivity.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50/70">
                <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                  {a.event}
                </td>
                <td className="px-5 py-3">
                  {a.user ? (
                    <Link href={`/admin/users/${a.userId}`} className="font-medium text-brand-600 hover:underline">
                      {a.user.email}
                    </Link>
                  ) : (
                    <span className="text-slate-400">system</span>
                  )}
                </td>
                <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-600">{a.detail || "—"}</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-400">{a.ip || "—"}</td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-xs tabular-nums text-slate-400">
                  {new Date(a.createdAt).toLocaleString("en-US")}
                </td>
              </tr>
            ))}
            {recentActivity.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                  No activity recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
