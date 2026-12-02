"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  Clock,
  ExternalLink,
  Layers,
  LoaderCircle,
  Minimize2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  TriangleAlert,
  X,
} from "lucide-react";
import type { SurveyOfferItem } from "@/app/api/surveys/live/route";
import { currentTimestampMs } from "@/lib/time";

const STORAGE_KEY = "skysurvey.awaiting";
const POLL_MS = 5000;
const MAX_WAIT_MS = 45 * 60 * 1000;
const RESTORE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

type FilterKey = "all" | "top" | "quick" | "high";
type SortKey = "recommended" | "pay_desc" | "time_asc" | "rate_desc" | "rating_desc";

type WallProvider = { key: string; label: string };

type Waiting = {
  txId: string;
  title: string;
  coins: number;
  usd?: number;
  loiMinutes: number;
  ts: number;
  url?: string | null;
  hidden?: boolean;
  timedOut?: boolean;
  result?: { status: "completed" | "screenout" | "reversed"; coins: number } | null;
};

function Stars({ avg }: { avg?: number | null }) {
  const filled = Math.round(avg ?? 0);
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={12}
          className={i <= filled ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}
        />
      ))}
    </span>
  );
}

export default function SurveyBoard({
  held,
  userCountry,
}: {
  held: boolean;
  userCountry: string;
}) {
  const router = useRouter();
  const [offers, setOffers] = useState<SurveyOfferItem[]>([]);
  const [wallProviders, setWallProviders] = useState<WallProvider[]>([]);
  const [demoMode, setDemoMode] = useState(false);
  const [loadingBoard, setLoadingBoard] = useState(!held);
  const [refreshing, setRefreshing] = useState(false);
  const [boardError, setBoardError] = useState("");
  const [canRefreshAt, setCanRefreshAt] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [selected, setSelected] = useState<SurveyOfferItem | null>(null);
  const [startingId, setStartingId] = useState<string | number | null>(null);
  const [startingWall, setStartingWall] = useState(false);
  const [actionError, setActionError] = useState("");
  const [waiting, setWaiting] = useState<Waiting | null>(null);

  const winRef = useRef<Window | null>(null);
  const baseTitle = useRef("SkySurvey");

  const updateWaiting = useCallback((fn: (w: Waiting) => Waiting) => {
    setWaiting((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      try {
        if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        else sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const clearWaiting = useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setWaiting(null);
    router.refresh();
  }, [router]);

  const fetchBoard = useCallback(async (isRefresh = false, silentStart = false) => {
    if (held) return;
    if (!silentStart) {
      if (isRefresh) setRefreshing(true);
      else setLoadingBoard(true);
    }
    if (!silentStart) setBoardError("");
    try {
      const res = await fetch(isRefresh ? "/api/surveys/live?refresh=1" : "/api/surveys/live", {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBoardError(data.error || "Could not load surveys right now.");
      } else {
        setOffers(data.offers ?? []);
        setWallProviders(data.wallProviders ?? []);
        setDemoMode(Boolean(data.demoMode));
        if (typeof data.canRefreshAt === "number") setCanRefreshAt(data.canRefreshAt);
        if (data.error) setBoardError(data.error);
        else setBoardError("");
      }
    } catch {
      setBoardError("Network error loading survey offers.");
    } finally {
      setLoadingBoard(false);
      setRefreshing(false);
    }
  }, [held]);

  useEffect(() => {
    if (held) return;
    let active = true;
    fetch("/api/surveys/live", { cache: "no-store" })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })).catch(() => ({ ok: false, data: {} })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setBoardError(data.error || "Could not load surveys right now.");
        } else {
          setOffers(data.offers ?? []);
          setWallProviders(data.wallProviders ?? []);
          setDemoMode(Boolean(data.demoMode));
          if (typeof data.canRefreshAt === "number") setCanRefreshAt(data.canRefreshAt);
          if (data.error) setBoardError(data.error);
        }
      })
      .catch(() => {
        if (active) setBoardError("Network error loading survey offers.");
      })
      .finally(() => {
        if (active) setLoadingBoard(false);
      });
    return () => {
      active = false;
    };
  }, [held]);

  // Cooldown ticker for refresh button
  useEffect(() => {
    if (canRefreshAt <= Date.now()) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [canRefreshAt]);

  // Restore pending waiting survey session
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const w = JSON.parse(raw) as Waiting;
      if (!w.txId || Date.now() - w.ts > RESTORE_MAX_AGE_MS) {
        sessionStorage.removeItem(STORAGE_KEY);
        return;
      }
      const id = requestAnimationFrame(() => setWaiting(w));
      return () => cancelAnimationFrame(id);
    } catch {
      // ignore
    }
  }, []);

  // Tab title notification when postback completes
  useEffect(() => {
    baseTitle.current = document.title;
    return () => {
      document.title = baseTitle.current;
    };
  }, []);

  const result = waiting?.result;
  useEffect(() => {
    if (!result) return;
    document.title =
      result.status === "completed"
        ? `✓ +${result.coins} coins — SkySurvey`
        : "✓ Survey update — SkySurvey";
    return () => {
      document.title = baseTitle.current;
    };
  }, [result]);

  // Escape key closes detail or result modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selected) setSelected(null);
      else if (waiting && !waiting.hidden && (waiting.result || waiting.timedOut)) clearWaiting();
      else if (waiting && !waiting.hidden) updateWaiting((w) => ({ ...w, hidden: true }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, waiting, clearWaiting, updateWaiting]);

  // Poll attempt status until postback arrives
  const txId = waiting?.txId;
  const finished = Boolean(waiting?.result || waiting?.timedOut);
  useEffect(() => {
    if (!txId || finished) return;
    let cancelled = false;
    const check = async () => {
      if (!txId || cancelled) return;
      try {
        const res = await fetch(`/api/attempts/tx/${txId}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data.status || data.status === "started") return;

        updateWaiting((w) =>
          w.txId === txId
            ? { ...w, hidden: false, result: { status: data.status, coins: data.coins ?? 0 } }
            : w,
        );
        try {
          winRef.current?.close();
        } catch {
          // ignore
        }
        winRef.current = null;
        window.focus();
        router.refresh();
        fetchBoard(false);
      } catch {
        // retry on next tick
      }
    };
    const timer = setInterval(() => {
      if (Date.now() - (waiting?.ts ?? Date.now()) > MAX_WAIT_MS) {
        updateWaiting((w) => (w.txId === txId ? { ...w, timedOut: true } : w));
        return;
      }
      check();
    }, POLL_MS);
    const immediate = setTimeout(check, 800);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearTimeout(immediate);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [txId, finished, waiting?.ts, updateWaiting, router, fetchBoard]);

  async function startOffer(s: SurveyOfferItem) {
    setStartingId(s.id);
    setActionError("");
    const win = window.open("about:blank", "_blank");
    try {
      const res = await fetch(
        s.liveProvider ? "/api/surveys/live/start" : `/api/surveys/${s.id}/start`,
        {
          method: "POST",
          ...(s.liveProvider
            ? {
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ provider: s.liveProvider, externalId: s.liveId }),
              }
            : {}),
        },
      );
      const data = await res.json().catch(() => ({}));
      setStartingId(null);
      if (!res.ok) {
        win?.close();
        setActionError(data.error || "Could not start the survey.");
        return;
      }
      setSelected(null);

      const external = Boolean(data.external) || /^https?:\/\//i.test(data.redirect);
      if (!external) {
        win?.close();
        router.push(data.redirect);
        return;
      }

      const url: string = data.redirect || data.embedUrl || "";
      const w: Waiting = {
        txId: data.txId,
        title: s.title,
        coins: s.coins,
        usd: s.usd,
        loiMinutes: s.loiMinutes,
        ts: currentTimestampMs(),
        url,
        hidden: false,
      };
      if (win) {
        winRef.current = win;
        win.location.href = url;
      }
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(w));
      } catch {
        // ignore
      }
      setWaiting(w);
    } catch {
      win?.close();
      setStartingId(null);
      setActionError("Network error while launching survey.");
    }
  }

  async function openWall(provider: WallProvider) {
    setStartingWall(true);
    setActionError("");
    const win = window.open("about:blank", "_blank");
    try {
      const res = await fetch("/api/surveys/live/wall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: provider.key }),
      });
      const data = await res.json().catch(() => ({}));
      setStartingWall(false);
      if (!res.ok) {
        win?.close();
        setActionError(data.error || "Could not open survey wall.");
        return;
      }

      const url: string = data.redirect || "";
      const w: Waiting = {
        txId: data.txId,
        title: `${provider.label} Full Survey Wall`,
        coins: 0,
        loiMinutes: 10,
        ts: currentTimestampMs(),
        url,
        hidden: false,
      };
      if (win) {
        winRef.current = win;
        win.location.href = url;
      }
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(w));
      } catch {
        // ignore
      }
      setWaiting(w);
    } catch {
      win?.close();
      setStartingWall(false);
      setActionError("Network error while opening survey wall.");
    }
  }

  function reopenSurvey() {
    if (!waiting?.url) return;
    const win = window.open(waiting.url, "_blank");
    if (win) winRef.current = win;
  }

  const visibleOffers = useMemo(() => {
    const filtered = offers.filter((o) => {
      if (filter === "top") return Boolean(o.top);
      if (filter === "quick") return o.loiMinutes <= 10;
      if (filter === "high") return o.usd >= 1;
      return true;
    });

    const sorted = [...filtered];
    if (sort === "pay_desc") sorted.sort((a, b) => b.coins - a.coins);
    else if (sort === "time_asc") sorted.sort((a, b) => a.loiMinutes - b.loiMinutes);
    else if (sort === "rate_desc") sorted.sort((a, b) => b.coinsPerMin - a.coinsPerMin);
    else if (sort === "rating_desc") sorted.sort((a, b) => (b.avgStars ?? 0) - (a.avgStars ?? 0));
    return sorted;
  }, [offers, filter, sort]);

  const cooldownLeft = Math.max(0, Math.ceil((canRefreshAt - nowTick) / 1000));

  if (held) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm font-medium text-red-700">
        Survey earning is paused while your account is on hold.
      </div>
    );
  }

  return (
    <section aria-label="Available surveys">
      {/* Section Header + Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Available surveys
            </h2>
            {!loadingBoard && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-slate-700">
                {visibleOffers.length}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Matched for {userCountry || "your region"} ·{" "}
            {demoMode ? "Practice mode (no live router set)" : "Upfront coins credited upon partner validation"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {wallProviders.map((wp) => (
            <button
              key={wp.key}
              type="button"
              disabled={startingWall}
              onClick={() => openWall(wp)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-100 disabled:opacity-50"
            >
              <Layers size={14} aria-hidden="true" />
              {startingWall ? "Opening…" : `Open ${wp.label} Wall`}
            </button>
          ))}
          <button
            type="button"
            disabled={refreshing || loadingBoard || cooldownLeft > 0}
            onClick={() => fetchBoard(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            {cooldownLeft > 0 ? `Wait ${cooldownLeft}s` : refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Filters & Sort Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter surveys">
          {(
            [
              { id: "all", label: "All offers" },
              { id: "top", label: "Top match" },
              { id: "quick", label: "Quick (≤10 min)" },
              { id: "high", label: "High pay ($1+)" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === f.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span>Sort:</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-brand-600"
          >
            <option value="recommended">Recommended</option>
            <option value="pay_desc">Highest coins</option>
            <option value="rate_desc">Best coins/min</option>
            <option value="time_asc">Shortest time</option>
            <option value="rating_desc">Top rated</option>
          </select>
        </label>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <TriangleAlert size={16} className="shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {boardError && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <CircleAlert size={16} className="shrink-0" aria-hidden="true" />
          <span>{boardError}</span>
        </div>
      )}

      {/* Pending minimized banner */}
      {waiting && waiting.hidden && !waiting.result && !waiting.timedOut && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5 text-brand-900">
            <LoaderCircle size={16} className="animate-spin text-brand-600" aria-hidden="true" />
            <span>
              Waiting for partner confirmation on <strong>{waiting.title}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {waiting.url && (
              <button
                type="button"
                onClick={reopenSurvey}
                className="rounded-lg border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                Re-open tab
              </button>
            )}
            <button
              type="button"
              onClick={() => updateWaiting((w) => ({ ...w, hidden: false }))}
              className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Show status
            </button>
          </div>
        </div>
      )}

      {/* Survey Cards Grid */}
      {loadingBoard ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex justify-between">
                <div className="h-5 w-20 rounded-full bg-slate-200" />
                <div className="h-5 w-16 rounded-full bg-slate-100" />
              </div>
              <div className="mt-5 h-7 w-28 rounded bg-slate-200" />
              <div className="mt-2 h-4 w-36 rounded bg-slate-100" />
              <div className="mt-6 h-10 w-full rounded-xl bg-slate-100" />
            </div>
          ))}
        </div>
      ) : visibleOffers.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-900">
            {offers.length > 0 ? "No offers match that filter" : "No surveys available right now"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {offers.length > 0
              ? "Try switching back to All offers or refreshing the board."
              : "New studies open throughout the day. Check your profile completeness or open the full partner wall."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {offers.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Show all offers
              </button>
            )}
            {wallProviders[0] && (
              <button
                type="button"
                onClick={() => openWall(wallProviders[0])}
                className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100"
              >
                Open {wallProviders[0].label} Wall
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleOffers.map((s) => {
            const isStarting = startingId === s.id;
            return (
              <article
                key={s.id}
                className="card-fintech card-fintech-hover flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  {/* Top metadata row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {s.top && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-200">
                          <Sparkles size={11} aria-hidden="true" />
                          Top match
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {s.category}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums text-slate-500">
                      <Clock size={12} aria-hidden="true" />~{s.loiMinutes}m
                    </span>
                  </div>

                  {/* Hero payout */}
                  <div className="mt-4 flex items-baseline justify-between gap-3">
                    <div>
                      <p className="font-mono text-2xl font-extrabold tabular-nums text-emerald-700">
                        +{s.coins.toLocaleString("en-US")}{" "}
                        <span className="text-sm font-bold text-emerald-600">coins</span>
                      </p>
                      <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-500">
                        ${s.usd.toFixed(2)} value · {s.coinsPerMin} coins/min
                      </p>
                    </div>
                  </div>

                  {/* Title & Rating */}
                  <h3 className="mt-3 line-clamp-1 text-sm font-bold text-slate-900">{s.title}</h3>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                    {s.avgStars ? (
                      <>
                        <Stars avg={s.avgStars} />
                        <span className="tabular-nums font-medium text-slate-700">
                          {s.avgStars.toFixed(1)}
                        </span>
                        {s.ratingCount ? <span>({s.ratingCount})</span> : null}
                      </>
                    ) : (
                      <span className="text-slate-400">New study</span>
                    )}
                    {s.conversionRate ? (
                      <span className="ml-auto rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                        {s.conversionRate}% conv
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isStarting}
                    onClick={() => startOffer(s)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    {isStarting ? (
                      <>
                        <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                        Launching…
                      </>
                    ) : (
                      <>
                        Start survey
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(s)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    Details
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Survey Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="survey-detail-title"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                  {selected.category}
                </span>
                <h3 id="survey-detail-title" className="mt-2 text-lg font-extrabold text-slate-900">
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close survey details"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center">
              <div>
                <dt className="text-[11px] font-medium text-slate-500">Reward</dt>
                <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-emerald-700">
                  +{selected.coins}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">Est. time</dt>
                <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                  ~{selected.loiMinutes}m
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">Rate</dt>
                <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-brand-700">
                  {selected.coinsPerMin}/m
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                Answer thoughtfully and keep your answers consistent with your profile. Rewards land
                in your withdrawable balance as soon as the research partner validates completion.
              </span>
            </div>

            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={startingId === selected.id}
                onClick={() => startOffer(selected)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {startingId === selected.id ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                    Launching…
                  </>
                ) : (
                  <>
                    Open survey
                    <ExternalLink size={15} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Waiting / Result Modal */}
      {waiting && !waiting.hidden && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {!waiting.result && !waiting.timedOut ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-200">
                  <LoaderCircle size={26} className="animate-spin" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                  Survey open in new tab
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Complete <strong>{waiting.title}</strong> in the partner tab. This screen updates
                  automatically once confirmed.
                </p>
                <div className="mt-5 flex flex-col gap-2">
                  {waiting.url && (
                    <button
                      type="button"
                      onClick={reopenSurvey}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
                    >
                      <ExternalLink size={15} aria-hidden="true" />
                      Re-open survey tab
                    </button>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateWaiting((w) => ({ ...w, hidden: true }))}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Minimize2 size={14} aria-hidden="true" />
                      Minimize
                    </button>
                    <button
                      type="button"
                      onClick={clearWaiting}
                      className="flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                    >
                      Stop checking
                    </button>
                  </div>
                </div>
              </>
            ) : waiting.result?.status === "completed" ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                  <Check size={28} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">Survey completed!</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  <strong className="font-mono text-base font-bold text-emerald-700">
                    +{waiting.result.coins} coins
                  </strong>{" "}
                  added to your withdrawable balance.
                </p>
                <button
                  type="button"
                  onClick={clearWaiting}
                  className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800"
                >
                  Back to surveys
                </button>
              </>
            ) : waiting.result?.status === "screenout" ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200">
                  <CircleAlert size={28} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">Screened out</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  {waiting.result.coins > 0
                    ? `You received +${waiting.result.coins} bonus coins for qualifying effort.`
                    : "The study quota filled or your profile didn't match this study. Try another survey."}
                </p>
                <button
                  type="button"
                  onClick={clearWaiting}
                  className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800"
                >
                  Back to surveys
                </button>
              </>
            ) : waiting.result?.status === "reversed" ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                  <TriangleAlert size={28} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">Completion reversed</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  The research partner reversed this completion, so those coins were deducted.
                </p>
                <button
                  type="button"
                  onClick={clearWaiting}
                  className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800"
                >
                  Close
                </button>
              </>
            ) : (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                  <Clock size={26} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">Still processing</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  The partner hasn&apos;t sent confirmation yet. Coins credit automatically when it arrives — check your Rewards page shortly.
                </p>
                <button
                  type="button"
                  onClick={clearWaiting}
                  className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800"
                >
                  Close
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
