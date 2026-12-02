import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Status = "active" | "held" | "blocked";

function statusOf(u: { isActive: boolean; heldUntil: Date | null }, now: Date): Status {
  if (!u.isActive) return "blocked";
  if (u.heldUntil && u.heldUntil.getTime() > now.getTime()) return "held";
  return "active";
}

const STATUS_STYLE: Record<Status, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  held: { label: "On hold", cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200" },
  blocked: { label: "Blocked", cls: "bg-red-50 text-red-700 ring-1 ring-red-200" },
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status: statusFilter = "all" } = await searchParams;
  const query = q.trim().toLowerCase();
  const now = new Date();

  const users = await prisma.user.findMany({
    where: { role: "user" },
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { _count: { select: { attempts: true, redeems: true } } },
  });

  const matched = users.filter((u) => {
    const s = statusOf(u, now);
    const matchesQuery =
      !query ||
      u.username.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "flagged" ? u.isFlagged : statusFilter === s);
    return matchesQuery && matchesStatus;
  });

  const filters: { id: string; label: string; count: number }[] = [
    { id: "all", label: "All", count: users.length },
    { id: "active", label: "Active", count: users.filter((u) => statusOf(u, now) === "active").length },
    { id: "held", label: "On hold", count: users.filter((u) => statusOf(u, now) === "held").length },
    { id: "blocked", label: "Blocked", count: users.filter((u) => statusOf(u, now) === "blocked").length },
    { id: "flagged", label: "Flagged", count: users.filter((u) => u.isFlagged).length },
  ];

  const filterLink = (id: string) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (id !== "all") params.set("status", id);
    const qs = params.toString();
    return `/admin/users${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Members</h1>
        <form className="flex gap-2">
          {statusFilter !== "all" && <input type="hidden" name="status" value={statusFilter} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search username or email…"
            className="w-64 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-600"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {filters.map((f) => {
          const activeFilter = statusFilter === f.id;
          return (
            <Link
              key={f.id}
              href={filterLink(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeFilter
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f.label}
              <span
                className={`ml-2 rounded-full px-1.5 py-0.5 font-mono text-[11px] ${
                  activeFilter ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {f.count}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="card-fintech mt-4 overflow-x-auto rounded-2xl">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Country</th>
              <th className="px-5 py-3">Score</th>
              <th className="px-5 py-3">Attempts</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Joined</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {matched.map((u) => {
              const s = statusOf(u, now);
              const style = STATUS_STYLE[s];
              return (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <div className="font-bold text-slate-900">{u.username || "—"}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-700">{u.country || "—"}</td>
                  <td className="px-5 py-3 font-mono text-xs font-bold text-slate-700">{u.score}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{u._count.attempts}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.cls}`}>
                      {style.label}
                    </span>
                    {u.isFlagged && (
                      <span className="ml-1.5 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-orange-200">
                        flagged
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs tabular-nums text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString("en-US")}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                    >
                      Inspect
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}
            {matched.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Showing {matched.length} of {users.length} users.
      </p>
    </div>
  );
}
