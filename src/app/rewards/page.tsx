import { redirect } from "next/navigation";
import { ArrowRight, ShieldAlert, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isHeld, holdDurationLeft } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { getWalletSummary } from "@/lib/ledger";
import { methodLabel } from "@/lib/redeem";
import RedeemForm from "@/components/RedeemForm";
import CoinLedger from "@/components/CoinLedger";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Rewards & Ledger",
};

const STATUS_BADGE: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-1 ring-red-200",
  approved: "bg-brand-50 text-brand-700 ring-1 ring-brand-200",
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
};

export default async function RewardsPage() {
  const user = await getSessionUser();
  if (!user || user.role === "admin") redirect("/login");

  const config = await getConfig();
  const wallet = await getWalletSummary(user.id);
  const held = isHeld(user);
  const holdLeft = holdDurationLeft(user);

  const [ledgerRows, allRedeems] = await Promise.all([
    prisma.coinTransaction.findMany({
      where: { userId: user.id },
      orderBy: { id: "desc" },
      take: 25,
    }),
    prisma.redeemRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const seqOf = new Map([...allRedeems].reverse().map((r, i) => [r.id, i + 1]));
  const ledgerInitial = ledgerRows.map((e) => ({
    id: e.id,
    type: e.type,
    category: e.category,
    description: e.description,
    coins: e.coins,
    createdAt: e.createdAt.toISOString(),
  }));

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col bg-[#f7f8fa]">
      <AppHeader active="rewards" balance={wallet.balance} />

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 py-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {held && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
              <ShieldAlert size={20} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
              <div>
                <p className="font-bold">Redemptions paused ({holdLeft} remaining)</p>
                <p className="mt-1 text-sm text-red-700">
                  Your account is currently on hold. Your history and coin ledger remain visible below.
                </p>
              </div>
            </div>
          )}

          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Rewards &amp; coin ledger
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            1 coin = ${(config.coin_rate_cents / 100).toFixed(2)} · Minimum cashout{" "}
            {config.min_cashout_coins.toLocaleString()} coins ($
            {((config.min_cashout_coins * config.coin_rate_cents) / 100).toFixed(2)}).
          </p>

          <h2 className="mt-8 text-base font-bold text-slate-900">Redemption history</h2>
          <div className="card-fintech mt-3 overflow-hidden rounded-2xl">
            {allRedeems.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No redemption requests yet. Once you hit {config.min_cashout_coins} coins, request your first gift card on the right.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {allRedeems.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                        <span>#{seqOf.get(r.id)}</span>
                        <span className="font-mono tabular-nums">{r.coins.toLocaleString()} coins</span>
                        <ArrowRight size={14} className="text-brand-600" aria-hidden="true" />
                        <span className="font-mono text-emerald-700">${(r.amountCents / 100).toFixed(2)}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {methodLabel(r.method)} → {r.destination}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Requested {r.createdAt.toLocaleString("en-US")}
                        {r.status === "paid" && r.processedAt
                          ? ` · Released ${r.processedAt.toLocaleString("en-US")}`
                          : ""}
                      </p>
                      {r.adminNote && (
                        <p className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700">
                          Note: {r.adminNote}
                        </p>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        STATUS_BADGE[r.status] ?? STATUS_BADGE.pending
                      }`}
                    >
                      {r.status === "paid"
                        ? "Released"
                        : r.status === "rejected"
                          ? "Rejected & refunded"
                          : r.status === "approved"
                            ? "Approved"
                            : "Pending review"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <h2 className="mt-8 text-base font-bold text-slate-900">Coin ledger</h2>
          <CoinLedger key={ledgerInitial[0]?.id ?? 0} initial={ledgerInitial} />
        </div>

        <aside className="card-fintech h-fit rounded-2xl p-6 lg:sticky lg:top-24">
          <div className="rounded-xl bg-[#0b1220] p-5 text-white">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Wallet size={14} aria-hidden="true" />
              Withdrawable now
            </p>
            <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-white">
              {wallet.withdrawable.toLocaleString("en-US")}{" "}
              <span className="text-sm font-semibold text-slate-400">coins</span>
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-400">
              ${((wallet.withdrawable * config.coin_rate_cents) / 100).toFixed(2)} available
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {held
                ? "Redemptions are paused during an account hold."
                : "Requests are reviewed by our team and delivered by email."}
            </p>
          </div>

          <div className="mt-6">
            {held ? (
              <div className="rounded-xl border border-dashed border-red-200 bg-red-50 p-5 text-center text-xs font-medium text-red-700">
                Redeeming is paused while your account is on hold.
              </div>
            ) : (
              <RedeemForm
                withdrawable={wallet.withdrawable}
                minCoins={config.min_cashout_coins}
                coinRateCents={config.coin_rate_cents}
                defaultEmail={user.email}
              />
            )}
          </div>
        </aside>
      </div>

      <AppFooter variant="app" />
    </main>
  );
}
