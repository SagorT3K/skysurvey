import { notFound, redirect } from "next/navigation";
import { Clock, Coins } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { coinsForPayout } from "@/lib/ledger";
import { effectiveSharePercent } from "@/lib/score";
import { demoSurveysAllowed } from "@/lib/providers";
import CompleteMockSurvey from "@/components/CompleteMockSurvey";
import Logo from "@/components/Logo";

export const dynamic = "force-dynamic";

export default async function MockSurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!demoSurveysAllowed()) redirect("/dashboard");

  const { id } = await params;
  const attemptId = Number(id);
  if (!Number.isInteger(attemptId) || attemptId <= 0) notFound();

  const [attempt, config] = await Promise.all([
    prisma.surveyAttempt.findUnique({
      where: { id: attemptId },
      include: { survey: true },
    }),
    getConfig(),
  ]);
  if (!attempt || attempt.userId !== user.id) notFound();

  const share = effectiveSharePercent(config.reward_share_percent, user.score);
  const rewardCoins = coinsForPayout(attempt.cpiCents, share, config.coin_rate_cents);

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col items-center justify-center bg-[#f7f8fa] px-4 py-12">
      <div className="mb-6">
        <Logo href="/dashboard" size="sm" />
      </div>
      <div className="card-fintech w-full max-w-lg rounded-2xl p-7">
        <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-brand-700">
          Practice survey · {attempt.survey.provider}
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold text-slate-900">{attempt.survey.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} aria-hidden="true" />~{attempt.survey.loiMinutes} minutes
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-700">
            <Coins size={14} aria-hidden="true" />+{rewardCoins} coins
          </span>
        </div>

        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((q) => (
            <div key={q} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">
                {q}. Sample research question {q}
              </p>
              <div className="mt-2.5 space-y-1.5 text-sm text-slate-600">
                {["Option A", "Option B", "Option C"].map((o) => (
                  <label key={o} className="flex cursor-pointer items-center gap-2">
                    <input type="radio" name={`q${q}`} className="accent-brand-600" /> {o}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <CompleteMockSurvey attemptId={attempt.id} disabled={attempt.status !== "started"} />
      </div>
    </main>
  );
}
