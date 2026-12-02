import LegalPage, { Section } from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/site";

export const metadata = { title: "Cookie Policy" };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy" updated="December 2026">
      <p>
        This policy explains how SkySurvey uses cookies and local storage. For general data
        practices, see our{" "}
        <a href="/privacy" className="font-semibold text-brand-600 underline">
          Privacy Policy
        </a>
        .
      </p>

      <Section heading="1. Categories we use">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Strictly necessary (always active):</strong> your HTTP-only authentication cookie (
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              ss_token
            </code>
            ), fraud-prevention signals, and your cookie-consent choice.
          </li>
          <li>
            <strong>Preferences (optional):</strong> remembers UI filters and survey session tracking
            in browser sessionStorage while you complete a survey.
          </li>
        </ul>
      </Section>

      <Section heading="2. Third-party partner cookies">
        <p>
          When you start a survey, you visit a research partner&apos;s site (such as CPX Research),
          which sets its own cookies under its own privacy policy.
        </p>
      </Section>

      <Section heading="3. Contact">
        <p>
          Questions? Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-brand-600 underline">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
