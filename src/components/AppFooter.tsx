import Link from "next/link";
import Logo from "@/components/Logo";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export default function AppFooter({ variant = "marketing" }: { variant?: "marketing" | "app" }) {
  return (
    <footer
      className={`border-t border-slate-200 bg-white ${
        variant === "app" ? "pb-20 lg:pb-8" : ""
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo href={variant === "app" ? "/dashboard" : "/"} size="sm" />
            <p className="max-w-xs text-sm leading-relaxed text-slate-500">
              Transparent paid surveys with upfront coin values and fast gift card redemptions from $5.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {variant === "app" ? (
                <>
                  <li><Link href="/dashboard" className="hover:text-slate-900">Available surveys</Link></li>
                  <li><Link href="/rewards" className="hover:text-slate-900">Redeem &amp; ledger</Link></li>
                  <li><Link href="/my-level" className="hover:text-slate-900">Trust level</Link></li>
                </>
              ) : (
                <>
                  <li><a href="#how" className="hover:text-slate-900">How it works</a></li>
                  <li><a href="#payouts" className="hover:text-slate-900">Payout tiers</a></li>
                  <li><a href="#faq" className="hover:text-slate-900">FAQ</a></li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Account</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {variant === "app" ? (
                <>
                  <li><Link href="/profile" className="hover:text-slate-900">Profile &amp; referrals</Link></li>
                  <li><Link href="/leaderboard" className="hover:text-slate-900">Leaderboard</Link></li>
                  <li><Link href="/notifications" className="hover:text-slate-900">Notifications</Link></li>
                </>
              ) : (
                <>
                  <li><Link href="/signup" className="hover:text-slate-900">Create free account</Link></li>
                  <li><Link href="/login" className="hover:text-slate-900">Sign in</Link></li>
                  <li><Link href="/forgot-password" className="hover:text-slate-900">Reset password</Link></li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Legal &amp; Support</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/privacy" className="hover:text-slate-900">Privacy policy</Link></li>
              <li><Link href="/terms" className="hover:text-slate-900">Terms of service</Link></li>
              <li><Link href="/cookies" className="hover:text-slate-900">Cookie policy</Link></li>
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-brand-600 hover:underline">
                  {SUPPORT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
          <p>18+ only · Verified member rewards</p>
        </div>
      </div>
    </footer>
  );
}
