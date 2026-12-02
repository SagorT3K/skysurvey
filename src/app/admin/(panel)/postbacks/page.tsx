import Link from "next/link";
import { CircleCheckBig, Radio, ShieldAlert, Undo2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { listProviders } from "@/lib/providers";

export const dynamic = "force-dynamic";

const OUTCOME_STYLE: Record<string, { cls: string; label: string }> = {
  credited: { cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200", label: "credited" },
  reversed: { cls: "bg-red-50 text-red-700 ring-1 ring-red-200", label: "reversed" },
  duplicate: { cls: "bg-slate-100 text-slate-600 ring-1 ring-slate-200", label: "duplicate" },
  bad_signature: { cls: "bg-red-50 text-red-700 ring-1 ring-red-200", label: "bad signature" },
  unknown_tx: { cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200", label: "unknown tx" },
  unknown_provider: { cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200", label: "unknown provider" },
  invalid: { cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200", label: "invalid" },
};

export default async function AdminPostbacksPage({
  searchParams,
}: {
  searchParams: Promise<{ outcome?: string; tx?: string }>;
}) {
  const { outcome = "all", tx = "" } = await searchParams;
  const txFilter = tx.trim();

  const providers = listProviders();
  const [logs, counts] = await Promise.all([
    prisma.postbackLog.findMany({
      where: {
        ...(outcome !== "all" ? { outcome } : {}),
        ...(txFilter ? { txId: { contains: txFilter } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.postbackLog.groupBy({ by: ["outcome"], _count: { _all: true } }),
  ]);

  const rejected = counts
    .filter((c) => c.outcome === "bad_signature" || c.outcome === "unknown_tx")
    .reduce((sum, c) => sum + c._count._all, 0);

  const filters = ["all", "credited", "reversed", "duplicate", "bad_signature", "invalid"];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Router postbacks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Immutable audit log of every server-to-server callback received from survey routers.
          </p>
        </div>
        <form className="flex gap-2">
          {outcome !== "all" && <input type="hidden" name="outcome" value={outcome} />}
          <input
            name="tx"
            defaultValue={tx}
            placeholder="Filter by txId…"
            className="w-56 rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs outline-none focus:border-brand-600"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      <section className="card-fintech mt-6 rounded-2xl p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Radio size={16} className="text-brand-600" aria-hidden="true" />
          Active provider endpoints ({providers.length})
        </h2>
        <div className="mt-3 space-y-2">
          {providers.length === 0 ? (
            <p className="text-sm text-amber-800">
              No live router configured via PROVIDERS env var.
            </p>
          ) : (
            providers.map((p) => (
              <div
                key={p.key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">{p.label}</p>
                  <p className="text-slate-500">
                    publisher {p.publisherId || "not set"} · sig {p.signatureMode} · payout {p.payoutUnit}
                  </p>
                </div>
                <code className="rounded-lg bg-white px-2.5 py-1 font-mono text-slate-700 ring-1 ring-slate-200">
                  /api/postback/{p.key}
                </code>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[
          { icon: CircleCheckBig, label: "Credited", value: counts.find((c) => c.outcome === "credited")?._count._all ?? 0 },
          { icon: Undo2, label: "Reversed", value: counts.find((c) => c.outcome === "reversed")?._count._all ?? 0 },
          { icon: ShieldAlert, label: "Rejected / Bad Sig", value: rejected },
        ].map(({ icon: Icon, ...c }) => (
          <div key={c.label} className="card-fintech rounded-2xl p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Icon size={14} aria-hidden="true" />
              {c.label}
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {filters.map((f) => {
          const params = new URLSearchParams();
          if (f !== "all") params.set("outcome", f);
          if (txFilter) params.set("tx", txFilter);
          const href = `/admin/postbacks${params.toString() ? `?${params.toString()}` : ""}`;
          return (
            <Link
              key={f}
              href={href}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                outcome === f
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f.replace("_", " ")}
            </Link>
          );
        })}
      </div>

      <div className="card-fintech mt-4 overflow-x-auto rounded-2xl">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Provider</th>
              <th className="px-4 py-3">Outcome</th>
              <th className="px-4 py-3">Transaction</th>
              <th className="px-4 py-3 text-right">Payout</th>
              <th className="px-4 py-3 text-right">Coins</th>
              <th className="px-4 py-3">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {logs.map((l) => {
              const style = OUTCOME_STYLE[l.outcome] ?? {
                cls: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
                label: l.outcome,
              };
              return (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs tabular-nums text-slate-500">
                    {new Date(l.createdAt).toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{l.provider}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.cls}`}>
                      {style.label}
                    </span>
                    {l.note && <span className="ml-2 text-xs text-slate-500">{l.note}</span>}
                    {l.query && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-[11px] font-medium text-brand-600">
                          Payload
                        </summary>
                        <code className="mt-1 block max-w-md break-all rounded bg-slate-50 p-2 font-mono text-[11px] text-slate-600">
                          {l.query}
                        </code>
                      </details>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{l.txId || "—"}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700">
                    {l.payoutCents ? `$${(l.payoutCents / 100).toFixed(2)}` : "—"}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono text-xs font-bold ${
                      l.coins < 0 ? "text-red-600" : "text-emerald-700"
                    }`}
                  >
                    {l.coins || "—"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-400">{l.ip}</td>
                </tr>
              );
            })}
            {logs.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  No postbacks match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
