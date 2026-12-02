import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Gift,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import AppFooter from "@/components/AppFooter";
import CookieConsent from "@/components/CookieConsent";
import Logo from "@/components/Logo";
import { getConfig } from "@/lib/config";
import { REDEEM_AMOUNT_CENTS, REDEEM_METHODS } from "@/lib/redeem";
import { LEVEL_TIERS } from "@/lib/score";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Home() {
  const config = await getConfig();
  const bonus = config.signup_bonus_coins;
  const hasBonus = bonus > 0;
  const fmtBonus = bonus.toLocaleString("en-US");
  const coinRate = config.coin_rate_cents;
  const minCoins = config.min_cashout_coins;
  const minUsd = ((minCoins * coinRate) / 100).toFixed(2);
  const baseShare = config.reward_share_percent;

  const payoutTiers = REDEEM_AMOUNT_CENTS.map((cents) => ({
    usd: `$${(cents / 100).toFixed(2)}`,
    coins: Math.round(cents / coinRate),
  }));

  const steps = [
    {
      num: "01",
      title: "Verify & join free",
      text: hasBonus
        ? `Create your account and verify your email in under a minute to claim ${fmtBonus} welcome coins.`
        : "Create your account and verify your email in under a minute. Free to join, no card required.",
    },
    {
      num: "02",
      title: "Pick upfront surveys",
      text: "Browse matched research studies with exact coin rewards, estimated minutes, and member ratings shown before you click.",
    },
    {
      num: "03",
      title: `Cash out from $${minUsd}`,
      text: "Exchange withdrawable coins for Amazon, Visa, Starbucks, Netflix, or Uber gift cards delivered straight to your email.",
    },
  ];

  const faqs = [
    {
      q: "How are survey coin rewards calculated?",
      a: `Every survey displays its exact coin reward and estimated duration before you start. 1 coin equals $${(coinRate / 100).toFixed(2)}. You earn ${baseShare}% of the research partner payout at Level 1, and each Trust Level adds +2% more.`,
    },
    {
      q: "When can I withdraw my coins?",
      a: `Coins from validated surveys enter your withdrawable balance immediately. Once you reach ${minCoins.toLocaleString("en-US")} coins ($${minUsd}), you can request a $5, $10, or $15 gift card from your Rewards page.`,
    },
    {
      q: "Which gift cards are supported?",
      a: "You can redeem for Amazon, Visa, Starbucks, Netflix, and Uber digital gift cards. Every request is reviewed by our team before release.",
    },
    {
      q: "How does the Trust Level system work?",
      a: "Every member begins at Level 1 (100 points). Daily check-ins (+2), completed surveys (+1), 7-day streaks (+10), and paid redemptions (+5) build your score. Every 100 points unlocks the next level and adds +2% to every survey reward.",
    },
    {
      q: "Why are accurate demographics and location required?",
      a: "Research partners match studies to real demographics and verify IP location to prevent duplicate or VPN traffic. Keeping your profile honest prevents reversals and unlocks higher-converting surveys.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
      },
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <main id="main-content" className="flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo href="/" />
          <nav aria-label="Landing sections" className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#how" className="transition hover:text-slate-900">How it works</a>
            <a href="#payouts" className="transition hover:text-slate-900">Payouts &amp; levels</a>
            <a href="#faq" className="transition hover:text-slate-900">FAQ</a>
          </nav>
          <div className="flex items-center gap-2.5 text-sm">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white bg-grid-fintech">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-22">
          <div>
            {hasBonus ? (
              <p className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-800">
                <Gift size={14} className="text-brand-600" aria-hidden="true" />
                {fmtBonus} welcome coins credited after email verification
              </p>
            ) : (
              <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-semibold text-slate-700">
                <ShieldCheck size={14} className="text-emerald-600" aria-hidden="true" />
                Verified market research rewards
              </p>
            )}

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.1]">
              Paid surveys with{" "}
              <span className="text-brand-600">upfront rewards</span> and clear payouts.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              See exact coin payouts, estimated survey length, and member ratings before you click.
              Convert coins into digital gift cards starting at just{" "}
              <strong className="font-semibold text-slate-900">
                {minCoins.toLocaleString("en-US")} coins (${minUsd})
              </strong>
              .
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
              >
                {hasBonus ? `Start & claim ${fmtBonus} coins` : "Create free account"}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Sign in to dashboard
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-100 pt-6">
              <div>
                <dt className="text-xs font-medium text-slate-500">Coin value</dt>
                <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                  1 = ${(coinRate / 100).toFixed(2)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Min cashout</dt>
                <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-emerald-700">
                  ${minUsd}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Level boost</dt>
                <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-brand-700">
                  +2% / Lv
                </dd>
              </div>
            </dl>
          </div>

          {/* Interactive-style Product Preview Card */}
          <div className="rounded-3xl border border-slate-200 bg-slate-50/90 p-5 shadow-lg shadow-slate-900/5">
            <div className="flex items-center justify-between px-1 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Sample Member Board
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Live partner feed
              </span>
            </div>

            {/* Midnight Slate Wallet Preview */}
            <div className="rounded-2xl bg-[#0b1220] p-5 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-400">Withdrawable balance</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-white">
                    420 <span className="text-base font-semibold text-slate-400">coins</span>
                  </p>
                  <p className="mt-0.5 text-xs tabular-nums text-emerald-400">$4.20 ready · 80 coins to $5 Amazon</p>
                </div>
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-sky-200">
                  Lv 2 · {baseShare + 2}% share
                </span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[84%] rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" />
              </div>
            </div>

            {/* Sample Upfront Survey Cards */}
            <div className="mt-3 space-y-2.5">
              {[
                {
                  badge: "Top match",
                  title: "CPX Research Study",
                  mins: 8,
                  coins: 120,
                  rate: "15.0 coins/min",
                },
                {
                  badge: "Quick pick",
                  title: "CPX Research Study",
                  mins: 5,
                  coins: 65,
                  rate: "13.0 coins/min",
                },
              ].map((offer, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                        <Sparkles size={11} aria-hidden="true" />
                        {offer.badge}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock size={12} aria-hidden="true" />~{offer.mins} min
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">{offer.title}</p>
                    <p className="text-xs font-medium text-slate-500">{offer.rate}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-extrabold tabular-nums text-emerald-700">
                      +{offer.coins}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      ${((offer.coins * coinRate) / 100).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Supported Gift Cards */}
      <section className="border-b border-slate-200 bg-[#f7f8fa] py-10">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-500">
            Redeem coins for digital gift cards
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {REDEEM_METHODS.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.logo}
                  alt=""
                  width={22}
                  height={22}
                  className="h-5 w-auto max-w-[80px] object-contain"
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-slate-800">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Workflow</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Three clear steps from signup to gift card
            </h2>
            <p className="mt-3 text-base text-slate-600">
              No hidden point conversions or surprise lockups. Every reward goes straight to your ledger.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div
                key={s.num}
                className="card-fintech rounded-2xl p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 font-mono text-sm font-bold text-brand-700 ring-1 ring-brand-200">
                  {s.num}
                </span>
                <h3 className="mt-5 text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Payout Tiers & Trust Levels */}
      <section id="payouts" className="border-y border-slate-200 bg-[#f7f8fa] py-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-2">
          {/* Payout Tiers */}
          <div className="card-fintech rounded-2xl p-7">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Coins size={15} aria-hidden="true" />
              Fixed cashout tiers
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
              Simple math: 1 coin = ${(coinRate / 100).toFixed(2)}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Your coins never expire while your account is active. Pick any tier once your balance
              hits {minCoins.toLocaleString("en-US")} coins.
            </p>

            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Coins</th>
                    <th className="px-4 py-3 text-right">Gift card value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {payoutTiers.map((tier) => (
                    <tr key={tier.usd}>
                      <td className="px-4 py-3.5 font-mono font-semibold tabular-nums text-slate-800">
                        {tier.coins.toLocaleString("en-US")} coins
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-emerald-700">
                        {tier.usd}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" aria-hidden="true" />
                Coins from validated completions are withdrawable immediately
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" aria-hidden="true" />
                Delivered straight to your verified account email
              </li>
            </ul>
          </div>

          {/* Trust Levels */}
          <div className="card-fintech rounded-2xl p-7">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700">
              <TrendingUp size={15} aria-hidden="true" />
              Trust level multiplier
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
              Earn up to +2% more every level
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Consistent daily check-ins, clean survey completions, and verified redemptions raise your
              trust score and permanently increase your survey share.
            </p>

            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Level</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3 text-right">Survey share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {LEVEL_TIERS.map((tier) => (
                    <tr key={tier.level}>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        Lv {tier.level} · {tier.label}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500">
                        {tier.minScore}+ pts
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-brand-700">
                        {baseShare + tier.bonusPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5">
              <Link
                href="/signup"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
              >
                {hasBonus ? `Join free & get ${fmtBonus} coins` : "Create free account"}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white py-20">
        <div className="mx-auto max-w-3xl px-4">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">FAQ</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Frequently asked questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map((f) => (
              <details
                key={f.q}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition open:border-brand-200 open:bg-brand-50/20"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-900 sm:text-base [&::-webkit-details-marker]:hidden">
                  <span>{f.q}</span>
                  <ChevronDown
                    size={18}
                    className="shrink-0 text-slate-400 transition-transform group-open:rotate-180 group-open:text-brand-600"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final Midnight CTA */}
      <section className="bg-[#0b1220] py-16 text-center text-white">
        <div className="mx-auto max-w-2xl px-4">
          <h2 className="text-3xl font-extrabold tracking-tight">
            Ready to start earning with transparent survey rates?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            {hasBonus
              ? `Create your free SkySurvey account, verify your email, and receive ${fmtBonus} welcome coins immediately.`
              : "Create your free SkySurvey account and start earning coins on verified surveys today."}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-brand-500"
            >
              Get started free
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center rounded-xl border border-white/20 px-7 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <AppFooter />
      <CookieConsent />
    </main>
  );
}
