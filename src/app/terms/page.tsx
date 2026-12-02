import LegalPage, { Section } from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/site";

export const metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions" updated="December 2026">
      <p>
        Welcome to SkySurvey. These Terms &amp; Conditions govern your access to and use of the
        SkySurvey platform. By creating an account or using the Service you agree to these Terms.
      </p>

      <Section heading="1. Eligibility">
        <p>
          You must be at least 18 years old (or the age of majority in your jurisdiction) and access
          the Service from your true country of residence. One account per person; duplicate accounts
          are prohibited.
        </p>
      </Section>

      <Section heading="2. Accounts &amp; security">
        <p>
          You agree to provide accurate registration and demographic information and safeguard your
          password. We may hold or suspend accounts that involve automation, VPN/proxy masking, or
          misrepresentation.
        </p>
      </Section>

      <Section heading="3. Earning coins &amp; reversals">
        <p>
          Coins are earned from validated survey completions, daily check-ins, and referrals. If a
          research partner reverses a completion due to quality or policy violations, the credited
          coins are deducted from your ledger (which may produce a negative balance until earned back).
        </p>
      </Section>

      <Section heading="4. Redemptions">
        <p>
          Coins are promotional loyalty points with no cash value until redeemed. Validated coins are
          withdrawable once you meet the minimum threshold (currently 500 coins = $5.00). Requests
          remain pending during verification and are delivered as digital gift cards to your account email.
        </p>
      </Section>

      <Section heading="5. Acceptable use">
        <p>
          You agree not to use bots, scripts, emulators, VPNs/proxies, or multiple accounts, nor
          attempt to complete the same survey multiple times.
        </p>
      </Section>

      <Section heading="6. Contact">
        <p>
          Questions about these Terms? Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-brand-600 underline">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
