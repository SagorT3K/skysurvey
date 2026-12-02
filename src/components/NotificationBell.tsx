"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bell, ArrowRight } from "lucide-react";
import { TYPE_META } from "@/lib/notification-meta";

type Entry = {
  id: number;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

const PAGE_SIZE = 20;

function groupLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfToday.getDate() - 1);
  if (d >= startOfToday) return "Today";
  if (d >= startOfYesterday) return "Yesterday";
  const days =
    (startOfToday.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
    86400000;
  if (days < 7) return "This week";
  if (days < 30) return "This month";
  return "Earlier";
}

function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function NotificationBell() {
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const inflight = useRef(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (alive) setUnread(data.unread ?? 0);
      } catch {
        // ignore transient polling error
      }
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const load = useCallback(
    async (reset: boolean, whichTab: "all" | "unread", beforeId: number | null) => {
      if (inflight.current) return;
      if (!reset && beforeId === null) return;
      inflight.current = true;
      setLoading(true);
      try {
        const params = new URLSearchParams({ filter: whichTab });
        if (!reset && beforeId !== null) params.set("before", String(beforeId));
        const res = await fetch(`/api/notifications?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const batch: Entry[] = data.entries ?? [];
        setEntries((prev) => (reset ? batch : [...prev, ...batch]));
        setUnread(data.unread ?? 0);
        setCursor(batch.length === PAGE_SIZE ? batch[batch.length - 1].id : null);
      } catch {
        // ignore
      } finally {
        setLoading(false);
        inflight.current = false;
      }
    },
    [],
  );

  const openPanel = useCallback(() => {
    setOpen(true);
    setEntries([]);
    setCursor(null);
    load(true, tab, null);
  }, [load, tab]);

  const closePanel = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  const markAllRead = useCallback(() => {
    fetch("/api/notifications", { method: "POST" }).catch(() => {});
    setUnread(0);
    setEntries((prev) => prev.map((e) => ({ ...e, read: true })));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closePanel]);

  const onScroll = () => {
    const el = listRef.current;
    if (!el || loading || cursor === null) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 80) {
      load(false, tab, cursor);
    }
  };

  const switchTab = (t: "all" | "unread") => {
    if (t === tab) return;
    setTab(t);
    setEntries([]);
    setCursor(null);
    load(true, t, null);
  };

  const rendered: ReactNode[] = [];
  let lastLabel = "";
  for (const n of entries) {
    const label = groupLabel(n.createdAt);
    if (label !== lastLabel) {
      rendered.push(
        <p
          key={`sep-${label}-${n.id}`}
          className="sticky top-0 z-10 border-b border-slate-100 bg-slate-50/95 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 backdrop-blur"
        >
          {label}
        </p>,
      );
      lastLabel = label;
    }
    const meta = TYPE_META[n.type] ?? TYPE_META.system;
    const Icon = meta.icon;
    rendered.push(
      <div
        key={n.id}
        className={`flex items-start gap-3 border-b border-slate-100 px-4 py-3 last:border-0 ${
          !n.read ? "bg-brand-50/60" : "bg-white"
        }`}
      >
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.cls}`}>
          <Icon size={15} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-sm leading-snug ${!n.read ? "font-semibold text-slate-900" : "text-slate-700"}`}>
            {n.title}
          </p>
          {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.body}</p>}
        </div>
        <span className="ml-1 flex shrink-0 items-center gap-1.5 pt-0.5">
          <span className="text-[11px] tabular-nums text-slate-400">{relTime(n.createdAt)}</span>
          {!n.read && <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="unread" />}
        </span>
      </div>,
    );
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? closePanel() : openPanel())}
        title="Notifications"
        aria-label={`Notifications${unread ? ` — ${unread} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <Bell size={18} aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold tabular-nums text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={closePanel} aria-hidden="true" />
          <div
            role="dialog"
            aria-label="Notifications"
            className="fixed right-2 top-16 z-50 flex h-[70vh] max-h-[32rem] w-[calc(100vw-1rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:right-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="text-sm font-bold text-slate-900">Notifications</p>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="flex gap-1 border-b border-slate-100 px-3 py-2">
              {(["all", "unread"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => switchTab(t)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition ${
                    tab === t
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div ref={listRef} onScroll={onScroll} className="flex-1 overflow-y-auto">
              {entries.length === 0 && !loading ? (
                <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500">
                  {tab === "unread"
                    ? "You're all caught up — no unread notifications."
                    : "No notifications yet. Completed surveys and payouts appear here."}
                </div>
              ) : (
                rendered
              )}
              {loading && <p className="p-3 text-center text-xs text-slate-400">Loading…</p>}
              {!loading && cursor === null && entries.length > 0 && (
                <p className="p-3 text-center text-xs text-slate-400">End of recent notifications</p>
              )}
            </div>
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              View full notification log
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
