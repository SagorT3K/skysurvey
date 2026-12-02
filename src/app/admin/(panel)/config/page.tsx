import { getConfig } from "@/lib/config";
import ConfigForm from "@/components/admin/ConfigForm";

export const dynamic = "force-dynamic";

export default async function AdminConfigPage() {
  const config = await getConfig();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Settings</h1>
      <p className="mt-1 text-sm text-slate-500">
        Platform economy, bonus rules, and anti-fraud limits. Updates take effect immediately.
      </p>
      <div className="mt-6">
        <ConfigForm initial={config} />
      </div>
    </div>
  );
}
