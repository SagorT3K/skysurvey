"use client";

import { useState } from "react";
import { CheckCheck } from "lucide-react";
import { TYPE_META } from "@/lib/notification-meta";

export type NotificationRow = {
  id: number;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export default function NotificationsFeed({
  initial,
}: {
  initial: NotificationRow[];
}) {
  const [items, setItems] = useState<NotificationRow[]>(initial);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState(false);

  const unreadCount = items.filter((i) => !i.read).length;
  const visible = tab === "unread" ? items.filter((i) => !i.read) : items;

  async function markAllRead() {
    setBusy(true);
    try {
      await fetch("/api/notifications", { method: "POST" });
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    } finally {
      setBusy(false);
    }
  }

  async function markOneRead(id: number) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  }

  return (
    <div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(["all", "unread"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                tab === t
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t}
              {t === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
            </button>
          ))}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <CheckCheck size={14} aria-hidden="true" />
            Mark all read
          </button>
        )}
      </div>

      <div className="mt-4 space-y-2.5">
        {visible.length === 0 ? (
          <div className="card-fintech rounded-2xl p-10 text-center text-sm text-slate-500">
            {tab === "unread"
              ? "You're all caught up — no unread notifications."
              : "Nothing here yet. Complete a survey and updates will appear here."}
          </div>
        ) : (
          visible.map((n) => {
            const meta = TYPE_META[n.type] ?? TYPE_META.system;
            const Icon = meta.icon;
            return (
              <div
                key={n.id}
                onClick={() => !n.read && markOneRead(n.id)}
                className={`card-fintech flex items-start gap-3 rounded-2xl p-4 transition ${
                  !n.read ? "cursor-pointer border-brand-200 bg-brand-50/40" : ""
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta.cls}`}
                >
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span>{n.title}</span>
                    {!n.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="unread" />
                    )}
                  </p>
                  {n.body && <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>}
                  <p className="mt-1 text-xs tabular-nums text-slate-400">
                    {new Date(n.createdAt).toLocaleString("en-US")}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
