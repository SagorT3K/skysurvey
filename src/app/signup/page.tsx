import { Suspense } from "react";
import SignupForm from "@/components/SignupForm";
import { getConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create Account",
};

export default async function SignupPage() {
  const config = await getConfig();
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen flex-1 items-center justify-center bg-[#f7f8fa] p-8 text-sm text-slate-500">
          Loading sign-up form…
        </main>
      }
    >
      <SignupForm signupBonus={config.signup_bonus_coins} />
    </Suspense>
  );
}
