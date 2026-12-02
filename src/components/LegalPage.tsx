import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AppFooter from "@/components/AppFooter";
import Logo from "@/components/Logo";

export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <main id="main-content" className="flex flex-1 flex-col bg-[#f7f8fa]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>
      <article className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <div className="card-fintech rounded-2xl p-6 sm:p-10">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">Last updated: {updated}</p>
          <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-600">{children}</div>
        </div>
      </article>
      <AppFooter />
    </main>
  );
}

export function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-slate-900">{heading}</h2>
      <div className="mt-2.5 space-y-3 leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}
