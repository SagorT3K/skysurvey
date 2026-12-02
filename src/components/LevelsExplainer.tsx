import { TrendingDown, TrendingUp } from "lucide-react";
import { LEVEL_TIERS } from "@/lib/score";

const EARN = [
  { what: "Daily check-in (once per 24h)", pts: "+2" },
  { what: "Completed survey", pts: "+1" },
  { what: "Released (paid) gift card", pts: "+5" },
  { what: "Invitee's first paid redemption", pts: "+5" },
  { what: "7-day active check-in streak", pts: "+10" },
];

const LOSE = [
  { what: "Missed check-in day (on return)", pts: "−1" },
  { what: "Demo screenout acknowledged", pts: "−5" },
  { what: "Survey reversal by partner", pts: "−10" },
  { what: "Account hold applied", pts: "−50" },
];

export default function LevelsExplainer({
  score,
  baseShare = 70,
}: {
  score: number;
  baseShare?: number;
}) {
  const level = Math.max(1, Math.floor(score / 100));

  return (
    <div className="space-y-6">
      <p className="text-sm leading-relaxed text-slate-600">
        Your trust score starts at <strong className="text-slate-900">100</strong> (Level 1). Every{" "}
        <strong className="text-slate-900">100 points</strong> unlocks the next Trust Level and adds{" "}
        <strong className="text-brand-700">+2%</strong> to your survey reward share. You are currently{" "}
        <strong className="text-slate-900">Level {level}</strong> with{" "}
        <strong className="font-mono text-slate-900">{score} pts</strong>.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
            <TrendingUp size={15} aria-hidden="true" />
            Earn trust points
          </p>
          <ul className="mt-3 space-y-2 text-sm text-emerald-950">
            {EARN.map((e) => (
              <li key={e.what} className="flex items-start justify-between gap-3">
                <span>{e.what}</span>
                <span className="shrink-0 font-mono font-bold text-emerald-700">{e.pts}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/70 p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-800">
            <TrendingDown size={15} aria-hidden="true" />
            Lose trust points
          </p>
          <ul className="mt-3 space-y-2 text-sm text-red-950">
            {LOSE.map((e) => (
              <li key={e.what} className="flex items-start justify-between gap-3">
                <span>{e.what}</span>
                <span className="shrink-0 font-mono font-bold text-red-700">{e.pts}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Level</th>
              <th className="px-4 py-2.5">Required score</th>
              <th className="px-4 py-2.5 text-right">Reward share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {LEVEL_TIERS.map((tier) => {
              const isCurrent = level === tier.level;
              return (
                <tr key={tier.level} className={isCurrent ? "bg-brand-50/70" : ""}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    Lv {tier.level} · {tier.label}
                    {isCurrent && (
                      <span className="ml-2 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                    {tier.minScore}+ pts
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-brand-700">
                    {baseShare + tier.bonusPercent}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
