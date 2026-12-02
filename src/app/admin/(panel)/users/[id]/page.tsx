import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Hourglass, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { isHeld } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { getWalletSummary } from "@/lib/ledger";
import { levelFromScore } from "@/lib/score";
import { relatedAccounts } from "@/lib/fraud";
import AdminUserActions from "@/components/admin/AdminUserActions";
import AdminCoinAdjustForm from "@/components/admin/AdminCoinAdjustForm";

export const dynamic = "force-dynamic";

function Demographics({ user }: { user: { [key: string]: string | undefined } }) {
  const rows: { label: string; value: string }[] = [
    { label: "Gender", value: user.gender || "" },
    { label: "Age group", value: user.ageGroup || "" },
    { label: "Ethnicity", value: user.ethnicity || "" },
    { label: "Education", value: user.education || "" },
    { label: "Household income", value: user.householdIncome || "" },
    { label: "Employment", value: user.employment || "" },
    { label: "State / region", value: user.state || "" },
  ];
  const filled = rows.filter((r) => r.value).length;
  return (
    <div className="card-fintech rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Self-reported demographics
        </h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            filled === rows.length ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          {filled}/{rows.length} filled
        </span>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
            <dt className="text-slate-500">{r.label}</dt>
            <dd className={`text-right font-semibold ${r.value ? "text-slate-800" : "text-slate-300"}`}>
              {r.value || "not provided"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) notFound();

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) notFound();

  const config = await getConfig();
  const [wallet, ledger, attempts, redeems, activity, siblings, scoreEvents, startedCount] =
    await Promise.all([
      getWalletSummary(user.id),
      prisma.coinTransaction.findMany({ where: { userId }, orderBy: { id: "desc" }, take: 30 }),
      prisma.surveyAttempt.findMany({
        where: { userId },
        orderBy: { startedAt: "desc" },
        take: 20,
        include: { survey: true },
      }),
      prisma.redeemRequest.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 10 }),
      prisma.activityLog.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
      relatedAccounts(user.id, user.signupIp),
      prisma.scoreEvent.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
      prisma.surveyAttempt.count({ where: { userId } }),
    ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back to users
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {user.username || user.email}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.email} · {user.country || "unknown"} · joined{" "}
            {new Date(user.createdAt).toLocaleDateString("en-US")} · ref{" "}
            <code className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-xs">
              {user.referralCode}
            </code>
          </p>
          <p className="mt-1 font-mono text-xs text-slate-400">
            Signup IP: {user.signupIp || "not recorded"}
          </p>
        </div>
        <AdminUserActions
          userId={user.id}
          isActive={user.isActive}
          isFlagged={user.isFlagged}
          isHeldNow={isHeld(user)}
        />
      </div>

      {isHeld(user) && user.heldUntil && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 font-bold text-amber-900">
            <Hourglass size={16} aria-hidden="true" />
            On hold until {new Date(user.heldUntil).toLocaleString("en-US")}
          </p>
          {user.holdReason && <p className="mt-1 text-sm text-amber-800">{user.holdReason}</p>}
        </div>
      )}

      {(user.isFlagged || siblings.length > 0) && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 font-bold text-amber-900">
            <ShieldAlert size={16} aria-hidden="true" />
            {user.isFlagged ? "Flagged for fraud review — payouts blocked" : "Shared signup IP"}
          </p>
          {user.flagReason && <p className="mt-1 text-sm text-amber-800">{user.flagReason}</p>}
          {siblings.length > 0 && (
            <p className="mt-2 text-sm text-amber-800">
              Other accounts on {user.signupIp}:{" "}
              {siblings.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && ", "}
                  <Link href={`/admin/users/${s.id}`} className="font-semibold underline">
                    {s.email}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            label: "Balance",
            value: wallet.balance.toLocaleString(),
            sub: `$${((wallet.balance * config.coin_rate_cents) / 100).toFixed(2)}`,
          },
          { label: "Withdrawable", value: wallet.withdrawable.toLocaleString(), sub: "available" },
          { label: "Trust score", value: String(user.score), sub: `Level ${levelFromScore(user.score)}` },
          { label: "Attempts", value: String(startedCount), sub: "lifetime" },
          {
            label: "Redemptions",
            value: String(redeems.length),
            sub: `${redeems.filter((r) => r.status === "paid").length} paid`,
          },
        ].map((c) => (
          <div key={c.label} className="card-fintech rounded-2xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{c.label}</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-slate-900">{c.value}</p>
            <p className="text-xs text-slate-500">{c.sub}</p>
          </div>
        ))}
      </div>

      <AdminCoinAdjustForm userId={user.id} />

      <Demographics
        user={{
          gender: user.gender,
          ageGroup: user.ageGroup,
          ethnicity: user.ethnicity,
          education: user.education,
          householdIncome: user.householdIncome,
          employment: user.employment,
          state: user.state,
        }}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-base font-bold text-slate-900">Coin ledger</h2>
          <div className="card-fintech max-h-96 overflow-y-auto rounded-2xl">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {ledger.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 capitalize text-slate-700">{t.category || t.type}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{t.description || "—"}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-bold ${
                        t.coins >= 0 ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {t.coins >= 0 ? "+" : ""}
                      {t.coins}
                    </td>
                  </tr>
                ))}
                {ledger.length === 0 && (
                  <tr>
                    <td className="px-4 py-8 text-center text-slate-500">No transactions.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-slate-900">Survey attempts</h2>
          <div className="card-fintech max-h-96 overflow-y-auto rounded-2xl">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 text-slate-700">{a.survey.title}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          a.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : a.status === "reversed"
                              ? "bg-red-50 text-red-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-500">
                      {a.coinsCredited} coins · ${(a.cpiCents / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
                {attempts.length === 0 && (
                  <tr>
                    <td className="px-4 py-8 text-center text-slate-500">No attempts yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card-fintech rounded-2xl p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Trust score history
          </h2>
          <div className="mt-3 max-h-64 overflow-y-auto text-sm">
            {scoreEvents.length === 0 && <p className="py-4 text-center text-slate-500">No events.</p>}
            <ul className="divide-y divide-slate-100">
              {scoreEvents.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-xs text-slate-600">
                    <strong className="capitalize text-slate-800">{e.reason.replaceAll("_", " ")}</strong>
                    {e.detail && ` · ${e.detail}`}
                  </span>
                  <span className={`font-mono text-xs font-bold ${e.delta >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                    {e.delta >= 0 ? "+" : ""}
                    {e.delta}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="card-fintech rounded-2xl p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Recent activity
          </h2>
          <div className="mt-3 max-h-64 overflow-y-auto text-xs">
            {activity.length === 0 && <p className="py-4 text-center text-slate-500">No activity.</p>}
            <ul className="divide-y divide-slate-100">
              {activity.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="text-slate-600">
                    <strong className="font-mono text-slate-900">{a.event}</strong>{" "}
                    {a.detail && `· ${a.detail}`}
                  </span>
                  <span className="shrink-0 font-mono text-slate-400">{a.ip}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
