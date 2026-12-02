import Link from "next/link";
import { CheckCircle2, CircleDashed, Plug } from "lucide-react";
import { listProviders } from "@/lib/providers";
import { SITE_URL } from "@/lib/site";
import ProviderTestButton from "@/components/admin/ProviderTestButton";

export const dynamic = "force-dynamic";

const KNOWN: Record<string, { name: string; signup: string }> = {
  cpx: { name: "CPX Research", signup: "https://publisher.cpx-research.com/" },
  torox: { name: "Torox", signup: "https://torox.io/register/" },
  inbrain: { name: "inBrain", signup: "https://publisher.inbrain.ai/account/signup" },
  theoremreach: { name: "TheoremReach", signup: "https://publishers.theoremreach.com/sign_up" },
  adgate: { name: "AdGate Media", signup: "https://dash.adgatemedia.com/account/signup" },
  trayistats: { name: "TrayiStats", signup: "https://trayi.co/" },
  bitlabs: { name: "BitLabs (50k+ MAU)", signup: "https://www.bitlabs.ai/" },
};

export default function AdminProvidersPage() {
  const providers = listProviders();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
        <Plug size={20} className="text-brand-600" aria-hidden="true" />
        Survey providers
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Routers configured via <code className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-xs">PROVIDERS</code>{" "}
        environment variables appear below with live connectivity checks.
      </p>

      <div className="card-fintech mt-5 rounded-2xl p-5">
        <p className="text-sm font-bold text-slate-900">Postback URL template</p>
        <p className="mt-1 text-xs text-slate-500">
          Set this in your router publisher dashboard (replace <code>:provider</code> with the key below):
        </p>
        <p className="mt-2 overflow-x-auto rounded-xl bg-[#0b1220] p-3.5 font-mono text-xs text-emerald-300">
          {SITE_URL}/api/postback/:provider
        </p>
      </div>

      {providers.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No providers configured yet. Set{" "}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs">PROVIDERS=cpx</code> and the
          matching <code className="rounded bg-slate-100 px-1 font-mono text-xs">PROVIDER_CPX_*</code>{" "}
          env vars in Vercel.
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {providers.map((p) => {
            const known = KNOWN[p.key];
            const needsApiKey = p.key !== "cpx";
            const miss: string[] = [];
            if (!p.publisherId) miss.push("PUBLISHER_ID");
            if (!p.apiKey && needsApiKey) miss.push("API_KEY");
            if (!p.secret) miss.push("SECRET");
            return (
              <div key={p.key} className="card-fintech rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">
                      {known?.name ?? p.label}{" "}
                      <span className="ml-1 rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                        {p.key}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Publisher ID: <strong className="font-mono">{p.publisherId || "unset"}</strong> ·
                      Signature: {p.signatureMode} · Survey list API:{" "}
                      {p.surveysUrl ? "enabled" : "wall-only"}
                    </p>
                  </div>
                  {miss.length === 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                      <CheckCircle2 size={14} aria-hidden="true" /> Ready
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                      <CircleDashed size={14} aria-hidden="true" /> Missing {miss.join(", ")}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <ProviderTestButton providerKey={p.key} />
                  {known && (
                    <a
                      href={known.signup}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      Publisher dashboard →
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Link
        href="/admin/postbacks"
        className="mt-6 inline-block text-xs font-semibold text-brand-600 hover:underline"
      >
        View router postbacks →
      </Link>
    </div>
  );
}
