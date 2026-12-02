import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getWalletSummary } from "@/lib/ledger";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import NotificationsFeed from "@/components/NotificationsFeed";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const user = await getSessionUser();
  if (!user || user.role === "admin") redirect("/login");

  const [wallet, rows] = await Promise.all([
    getWalletSummary(user.id),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { id: "desc" },
      take: 60,
    }),
  ]);

  const initial = rows.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <main id="main-content" className="flex min-h-screen flex-1 flex-col bg-[#f7f8fa]">
      <AppHeader active="surveys" balance={wallet.balance} />

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <Bell size={22} className="text-brand-600" aria-hidden="true" />
          Notifications
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Survey credits, payouts, referrals, and account updates.
        </p>

        <NotificationsFeed initial={initial} />
      </div>

      <AppFooter variant="app" />
    </main>
  );
}
