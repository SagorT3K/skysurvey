import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import Logo from "@/components/Logo";

export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col items-center justify-center bg-grid-fintech px-4 py-16">
      <div className="mb-8">
        <Logo href="/" />
      </div>
      <div className="card-fintech w-full max-w-md rounded-2xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-200">
          <Compass size={24} aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-slate-400">
          404 · Not found
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The link may have moved or expired. Head back to the main dashboard or home page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to home
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Open dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
