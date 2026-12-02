import LegalPage, { Section } from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/site";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 2026">
      <p>
        SkySurvey (&ldquo;we&rdquo;, &ldquo;us&rdquo;) respects your privacy. This policy explains
        what personal data we collect, why we collect it, how we use and share it, and the rights
        you have. For UK/EU users, this policy serves as our GDPR notice; for California residents,
        it covers CCPA/CPRA rights.
      </p>

      <Section heading="1. Data we collect">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Account data:</strong> email address, display name, password (hashed), country of residence.</li>
          <li><strong>Reward data:</strong> coin balance, ledger transactions, and gift card redemption requests.</li>
          <li><strong>Survey data:</strong> optional demographic fields and qualification/completion outcomes reported by market research partners.</li>
          <li><strong>Technical data:</strong> IP address, browser user-agent, and anti-fraud signals (VPN/proxy/duplicate-account protection). We do not knowingly collect data from anyone under 18.</li>
        </ul>
      </Section>

      <Section heading="2. How we use your data">
        <ul className="list-disc space-y-2 pl-5">
          <li>To operate your account, calculate rewards, and prevent double-crediting or abuse.</li>
          <li>To match you with eligible surveys from configured research partners such as CPX Research.</li>
          <li>To review and fulfill digital gift card redemptions and provide member support.</li>
        </ul>
      </Section>

      <Section heading="3. Sharing">
        <p>
          We share limited technical and routing identifiers with <strong>market research partners</strong>{" "}
          to deliver surveys and validate completions, and with transactional infrastructure providers
          (email delivery and hosting). We never sell your personal data.
        </p>
      </Section>

      <Section heading="4. Retention">
        <p>
          We retain account and ledger records while your account is active and as needed for
          fraud-prevention, tax, and dispute audit trails.
        </p>
      </Section>

      <Section heading="5. Your rights &amp; contact">
        <p>
          You may request access, correction, export, or deletion of your personal data by emailing{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-brand-600 underline">
            {SUPPORT_EMAIL}
          </a>
          . We respond within 30 days.
        </p>
      </Section>
    </LegalPage>
  );
}
