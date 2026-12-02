import { redirect } from "next/navigation";
import { CalendarDays, Globe2, Mail, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isHeld, holdDurationLeft } from "@/lib/auth";
import { getWalletSummary } from "@/lib/ledger";
import { levelFromScore, levelProgress } from "@/lib/score";
import { getConfig } from "@/lib/config";
import { DEMOGRAPHIC_OPTIONS } from "@/lib/demographics";
import { countryLabel } from "@/lib/countries";
import { SITE_URL } from "@/lib/site";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import ProfileForm from "@/components/ProfileForm";
import CopyReferralLink from "@/components/CopyReferralLink";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profile & Referrals",
};

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user || user.role === "admin") redirect("/login");

  const config = await getConfig();
  const wallet = await getWalletSummary(user.id);
  const held = isHeld(user);
  const holdLeft = holdDurationLeft(user);
  const referredCount = await prisma.user.count({ where: { referredById: user.id } });

  const demoValues = [
    user.gender,
    user.ageGroup,
    user.ethnicity,
    user.education,
    user.householdIncome,
    user.employment,
    user.state,
  ];
  const filled = demoValues.filter(Boolean).length;
  const totalFields = demoValues.length;
  const prog = levelProgress(user.score);
  const referralUrl = `${SITE_URL}/signup?ref=${user.referralCode}`;

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col bg-[#f7f8fa]">
      <AppHeader active="profile" balance={wallet.balance} />

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Your profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your demographic details accurate so survey partners match you cleanly and avoid reversals.
        </p>

        {held && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
            <ShieldAlert size={20} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <p className="font-bold">Account hold active ({holdLeft} remaining)</p>
              <p className="mt-1 text-sm text-red-700">
                Profile editing is paused while your account is under review.
              </p>
            </div>
          </div>
        )}

        {/* Account Snapshot */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-fintech rounded-2xl p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Mail size={14} aria-hidden="true" />
              Email
            </p>
            <p className="mt-1.5 truncate text-sm font-bold text-slate-900">{user.email}</p>
          </div>

          <div className="card-fintech rounded-2xl p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Globe2 size={14} aria-hidden="true" />
              Country
            </p>
            <p className="mt-1.5 text-sm font-bold text-slate-900">
              {countryLabel(user.country)}
            </p>
          </div>

          <div className="card-fintech rounded-2xl p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <CalendarDays size={14} aria-hidden="true" />
              Member since
            </p>
            <p className="mt-1.5 text-sm font-bold text-slate-900">
              {new Date(user.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>

          <div className="card-fintech rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Trust level</p>
            <p className="mt-1.5 font-mono text-sm font-bold text-slate-900">
              Lv {levelFromScore(user.score)}{" "}
              <span className="font-normal text-slate-500">({user.score} pts)</span>
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand-600"
                style={{ width: `${prog.pct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {prog.remaining} pts to Level {prog.level + 1}
            </p>
          </div>
        </div>

        {/* Demographics Completeness Banner */}
        <div
          className={`mt-4 flex items-center gap-3 rounded-2xl border p-4 text-sm font-medium ${
            filled === totalFields
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {filled === totalFields ? (
            <ShieldCheck size={18} className="shrink-0 text-emerald-600" aria-hidden="true" />
          ) : (
            <ShieldAlert size={18} className="shrink-0 text-amber-600" aria-hidden="true" />
          )}
          <span>
            {filled === totalFields
              ? "Profile complete — all 7 demographic details filled."
              : `${filled} of ${totalFields} demographic fields filled. Complete profiles reduce screenouts and qualify for more studies.`}
          </span>
        </div>

        {/* Edit Form */}
        <div className="card-fintech mt-6 rounded-2xl p-6">
          <h2 className="text-base font-bold text-slate-900">Personal &amp; demographic details</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Visible only to you and the review team for dispute verification.
          </p>
          <div className="mt-5">
            <ProfileForm
              disabled={held}
              initial={{
                username: user.username,
                state: user.state,
                gender: user.gender,
                ageGroup: user.ageGroup,
                ethnicity: user.ethnicity,
                education: user.education,
                householdIncome: user.householdIncome,
                employment: user.employment,
              }}
              options={DEMOGRAPHIC_OPTIONS}
            />
          </div>
        </div>

        {/* Referrals */}
        <div className="card-fintech mt-6 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Users size={18} className="text-brand-600" aria-hidden="true" />
              Invite friends
            </h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-700">
              {referredCount} invited
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Earn <strong className="text-slate-900">{config.referral_bonus_coins} coins</strong> when
            a friend verifies their account using your link (from a separate household/IP), plus{" "}
            <strong className="text-slate-900">+5 trust score</strong> when they complete their first
            paid gift card redemption.
          </p>
          <CopyReferralLink link={referralUrl} />
        </div>
      </div>

      <AppFooter variant="app" />
    </main>
  );
}
