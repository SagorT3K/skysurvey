import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const metadata = {
  title: "Reset Password",
};

export default function ForgotPasswordPage() {
  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col items-center justify-center bg-grid-fintech px-4 py-12">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Logo href="/" />
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

      <div className="card-fintech w-full max-w-md rounded-2xl p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-600">
          We&apos;ll email a 6-digit verification code so you can choose a new password.
        </p>

        <ForgotPasswordForm />
      </div>
    </main>
  );
}
