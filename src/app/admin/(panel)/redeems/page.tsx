import Link from "next/link";
import { Globe2, Mail, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { methodLabel } from "@/lib/redeem";
import { levelFromScore } from "@/lib/score";
import RedeemActions from "@/components/admin/RedeemActions";

export const dynamic = "force-dynamic";

type RedeemRow = {
  id: number;
  userId: number;
  coins: number;
  amountCents: number;
  method: string;
  destination: string;
  status: string;
  adminNote: string;
  createdAt: Date;
  processedAt: Date | null;
  user: { username: string; email: string; country: string; score: number };
};

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pending review", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  approved: { label: "Approved", cls: "bg-brand-50 text-brand-700 ring-brand-200" },
  paid: { label: "Released", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  rejected: { label: "Rejected", cls: "bg-red-50 text-red-700 ring-red-200" },
};

function RedeemCard({ r, seq, actions }: { r: RedeemRow; seq: number; actions?: React.ReactNode }) {
  const status = STATUS[r.status] ?? STATUS.pending;
  return (
    <div className="card-fintech overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 font-mono text-xs font-bold text-slate-700">
            #{seq}
          </span>
          <div>
            <Link
              href={`/admin/users/${r.userId}`}
              className="flex items-center gap-1.5 text-sm font-bold text-slate-900 hover:text-brand-600 hover:underline"
            >
              <UserRound size={14} className="text-slate-400" aria-hidden="true" />
              {r.user.username || r.user.email}
              <span className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                Lv {levelFromScore(r.user.score)}
              </span>
            </Link>
            <p className="text-xs text-slate-500">
              {r.user.email} · ID {r.id} · {new Date(r.createdAt).toLocaleString("en-US")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-lg font-extrabold text-slate-900">
            ${(r.amountCents / 100).toFixed(2)}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${status.cls}`}>
            {status.label}
          </span>
        </div>
      </div>

      <div className="grid gap-4 px-5 py-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Method</p>
          <p className="mt-0.5 font-semibold text-slate-800">{methodLabel(r.method)}</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recipient</p>
          <p className="mt-0.5 flex items-center gap-1.5 break-all font-medium text-slate-800">
            <Mail size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
            {r.destination}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Coins</p>
          <p className="mt-0.5 font-mono font-semibold text-slate-800">
            {r.coins.toLocaleString()} coins
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Country</p>
          <p className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-800">
            <Globe2 size={13} className="text-slate-400" aria-hidden="true" />
            {r.user.country || "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
        <p className="text-xs text-slate-500">
          {r.status === "paid" && r.processedAt && `Released ${new Date(r.processedAt).toLocaleString("en-US")}`}
          {r.status === "pending" && "Awaiting team verification"}
          {r.status === "approved" && "Approved — release payment"}
          {r.status === "rejected" && r.processedAt && `Rejected ${new Date(r.processedAt).toLocaleString("en-US")}`}
          {r.adminNote && ` · Note: ${r.adminNote}`}
        </p>
        {actions}
      </div>
    </div>
  );
}

export default async function AdminRedeemsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = tab === "paid" ? "paid" : tab === "rejected" ? "rejected" : "pending";

  const all = await prisma.redeemRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { username: true, email: true, country: true, score: true } } },
  });

  const seqOf = new Map<number, number>();
  const perUser = new Map<number, number>();
  for (const r of [...all].sort((a, b) => a.id - b.id)) {
    const n = (perUser.get(r.userId) ?? 0) + 1;
    perUser.set(r.userId, n);
    seqOf.set(r.id, n);
  }

  const pending = all
    .filter((r) => r.status === "pending" || r.status === "approved")
    .sort((a, b) => levelFromScore(b.user.score) - levelFromScore(a.user.score));
  const paid = all.filter((r) => r.status === "paid");
  const rejected = all.filter((r) => r.status === "rejected");

  const tabs = [
    { id: "pending", label: "Pending", count: pending.length },
    { id: "paid", label: "Paid", count: paid.length },
    { id: "rejected", label: "Rejected", count: rejected.length },
  ];

  const shown = active === "paid" ? paid : active === "rejected" ? rejected : pending;

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Redeem requests</h1>
      <p className="mt-1 text-sm text-slate-500">
        Release verified gift cards (emails user automatically) or reject to refund coins atomically.
      </p>

      <div className="mt-5 flex gap-2 border-b border-slate-200">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/admin/redeems?tab=${t.id}`}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              active === t.id
                ? "border-slate-900 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
            <span
              className={`ml-2 rounded-full px-2 py-0.5 font-mono text-xs ${
                active === t.id ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-600"
              }`}
            >
              {t.count}
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No {active} requests.
          </div>
        ) : (
          shown.map((r) => (
            <RedeemCard
              key={r.id}
              r={r}
              seq={seqOf.get(r.id) ?? 0}
              actions={active === "pending" ? <RedeemActions redeemId={r.id} status={r.status} /> : undefined}
            />
          ))
        )}
      </div>
    </div>
  );
}
