import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f8fa] md:flex-row">
      <AdminNav adminEmail={admin.email} />
      <main id="main-content" className="flex-1 p-5 md:p-8">
        {children}
      </main>
    </div>
  );
}
