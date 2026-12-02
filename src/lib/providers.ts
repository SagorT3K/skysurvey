import crypto from "node:crypto";

/**
 * Router / survey-aggregator integration layer.
 * Every provider (CPX Research, Torox, BitLabs, etc.) is configured via env vars
 * so entry URLs, survey list fetching, and postback signature verification remain
 * completely decoupled and production-compatible.
 */

export type SignatureMode = "none" | "md5" | "sha1" | "sha256" | "hmac-sha256";

export type ProviderDef = {
  key: string;
  label: string;
  publisherId: string;
  apiKey: string;
  secret: string;
  entryUrl: string;
  entryHashMode: SignatureMode;
  entryHashTemplate: string;
  signatureMode: SignatureMode;
  signatureParam: string;
  signatureTemplate: string;
  paramTxId: string;
  paramProviderTxId: string;
  paramPayout: string;
  paramStatus: string;
  payoutUnit: "usd" | "cents";
  statusOk: string[];
  statusReverse: string[];
  statusScreenout: string[];
  ipAllowlist: string[];
  surveysUrl: string;
  surveyLimit: number;
};

function env(key: string, fallback = "") {
  return (process.env[key] ?? "").trim() || fallback;
}

function list(value: string) {
  return value
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
}

function envPrefix(key: string) {
  return `PROVIDER_${key.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
}

const SIG_MODES: string[] = ["none", "md5", "sha1", "sha256", "hmac-sha256"];

function parseMode(value: string): SignatureMode {
  const mode = value.toLowerCase();
  return SIG_MODES.includes(mode) ? (mode as SignatureMode) : "none";
}

function digest(mode: SignatureMode, secret: string, base: string): string {
  if (mode === "none") return "";
  return mode === "hmac-sha256"
    ? crypto.createHmac("sha256", secret).update(base).digest("hex")
    : crypto.createHash(mode).update(base).digest("hex");
}

export function getProvider(key: string): ProviderDef | null {
  const normalized = key.toLowerCase();
  if (!list(env("PROVIDERS")).includes(normalized)) return null;

  const p = envPrefix(normalized);
  const entryUrl = env(`${p}_ENTRY_URL`);
  if (!entryUrl) return null;

  const mode = env(`${p}_SIG_MODE`, "none").toLowerCase() as SignatureMode;
  const defaultTemplate = mode === "hmac-sha256" ? "{txId}{payout}" : "{txId}{payout}{secret}";
  return {
    key: normalized,
    label: env(`${p}_LABEL`, normalized),
    publisherId: env(`${p}_PUBLISHER_ID`),
    apiKey: env(`${p}_API_KEY`),
    secret: env(`${p}_SECRET`),
    entryUrl,
    entryHashMode: parseMode(env(`${p}_ENTRY_HASH_MODE`, "none")),
    entryHashTemplate: env(`${p}_ENTRY_HASH_TEMPLATE`, "{userId}-{secret}"),
    signatureMode: parseMode(mode),
    signatureParam: env(`${p}_SIG_PARAM`, "hash"),
    signatureTemplate: env(`${p}_SIG_TEMPLATE`, defaultTemplate),
    paramTxId: env(`${p}_P_TXID`, "txId"),
    paramProviderTxId: env(`${p}_P_PROVIDER_TXID`, "trans_id"),
    paramPayout: env(`${p}_P_PAYOUT`, "payout"),
    paramStatus: env(`${p}_P_STATUS`, "status"),
    payoutUnit: env(`${p}_PAYOUT_UNIT`, "usd") === "cents" ? "cents" : "usd",
    statusOk: list(env(`${p}_STATUS_OK`, "1,complete,completed")),
    statusReverse: list(env(`${p}_STATUS_REVERSE`, "2,reversal,reversed,chargeback")),
    statusScreenout: list(env(`${p}_STATUS_SCREEN`, "3,screenout,disqualified")),
    ipAllowlist: list(env(`${p}_IP_ALLOWLIST`)),
    surveysUrl: env(`${p}_SURVEYS_URL`),
    surveyLimit: Math.max(1, Math.min(50, Number(env(`${p}_SURVEYS_LIMIT`, "12")) || 12)),
  };
}

export function listProviders(): ProviderDef[] {
  return list(env("PROVIDERS"))
    .map(getProvider)
    .filter((p): p is ProviderDef => p !== null);
}

/**
 * Built-in practice/demo surveys are enabled only when no live survey router
 * is configured (local setup) or when explicitly opted in via ALLOW_DEMO_SURVEYS=true.
 */
export function demoSurveysAllowed(): boolean {
  return listProviders().length === 0 || process.env.ALLOW_DEMO_SURVEYS === "true";
}

const PARTNER_NAMES: Record<string, string> = {
  cpx: "CPX Research",
  trayistats: "TrayiStats",
  bitlabs: "BitLabs",
  inbrain: "inBrain",
  adgate: "AdGate Media",
  theoremreach: "TheoremReach",
  torox: "Torox",
  mock: "Practice survey",
};

export function partnerName(key: string): string {
  const normalized = key.toLowerCase();
  return PARTNER_NAMES[normalized] ?? getProvider(normalized)?.label ?? normalized;
}

type TemplateVars = Record<string, string>;

function fill(template: string, vars: TemplateVars) {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? "");
}

export function buildEntryUrl(
  provider: ProviderDef,
  vars: { txId: string; userId: number; surveyId: number; externalId: string; country: string; ip: string },
) {
  const urlVars: TemplateVars = {
    publisherId: provider.publisherId,
    apiKey: provider.apiKey,
    txId: vars.txId,
    userId: String(vars.userId),
    surveyId: String(vars.surveyId),
    externalId: vars.externalId,
    country: vars.country,
    ip: vars.ip,
  };

  if (provider.entryHashMode !== "none") {
    const base = fill(provider.entryHashTemplate, { ...urlVars, secret: provider.secret });
    urlVars.entryHash = digest(provider.entryHashMode, provider.secret, base);
  }

  return fill(provider.entryUrl, urlVars);
}

export function verifySignature(provider: ProviderDef, query: URLSearchParams): boolean {
  if (provider.signatureMode === "none") return true;
  if (!provider.secret) return false;

  const supplied = query.get(provider.signatureParam) || "";
  if (!supplied) return false;

  const vars: TemplateVars = { secret: provider.secret, publisherId: provider.publisherId };
  for (const [k, v] of query.entries()) vars[k] = v;
  vars.txId = query.get(provider.paramTxId) || "";
  vars.payout = query.get(provider.paramPayout) || "";
  vars.status = query.get(provider.paramStatus) || "";

  const base = fill(provider.signatureTemplate, vars);
  const expected = digest(provider.signatureMode, provider.secret, base);

  const a = Buffer.from(expected.toLowerCase());
  const b = Buffer.from(supplied.toLowerCase());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export type PostbackKind = "complete" | "reversal" | "screenout" | "unknown";

export type ParsedPostback = {
  txId: string;
  providerTxId: string;
  kind: PostbackKind;
  payoutCents: number;
  rawStatus: string;
};

export function parsePostback(provider: ProviderDef, query: URLSearchParams): ParsedPostback {
  const rawStatus = (query.get(provider.paramStatus) || "").trim();
  const status = rawStatus.toLowerCase();

  const kind: PostbackKind = provider.statusOk.includes(status)
    ? "complete"
    : provider.statusReverse.includes(status)
      ? "reversal"
      : provider.statusScreenout.includes(status)
        ? "screenout"
        : "unknown";

  const rawPayout = Number((query.get(provider.paramPayout) || "0").replace(/[^0-9.\-]/g, ""));
  const payout = Number.isFinite(rawPayout) ? Math.abs(rawPayout) : 0;

  return {
    txId: (query.get(provider.paramTxId) || "").trim(),
    providerTxId: (query.get(provider.paramProviderTxId) || "").trim(),
    kind,
    payoutCents: Math.round(provider.payoutUnit === "cents" ? payout : payout * 100),
    rawStatus,
  };
}

export function ipAllowed(provider: ProviderDef, ip: string) {
  if (provider.ipAllowlist.length === 0) return true;
  return provider.ipAllowlist.includes(ip.toLowerCase());
}

export type LiveSurvey = {
  externalId: string;
  cpiCents: number;
  loiMinutes: number;
  ratingAvg: number | null;
  ratingCount: number;
  conversionRate: number | null;
  surveyType: string;
  top: boolean;
  href: string;
};

function parseNum(v: unknown): number {
  const n = Number(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Normalizes raw survey JSON rows from routers like CPX Research.
 * Exported separately so unit tests can verify parsing & sorting deterministically.
 */
export function parseProviderSurveyRows(rows: unknown[]): LiveSurvey[] {
  return rows
    .map((raw): LiveSurvey | null => {
      const row = (raw ?? {}) as Record<string, unknown>;
      const externalId = String(row.id ?? row.survey_id ?? row.offer_id ?? "").trim();
      const href = String(
        row.href_new ?? row.href ?? row.entry_url ?? row.entry_link ?? row.link ?? "",
      ).trim();
      if (!externalId || !/^https?:\/\//i.test(href)) return null;

      const usdCents = parseNum(row.payout_publisher_usd) * 100;
      const fallbackCents = parseNum(row.cpi ?? row.payout) * 100;
      const ratingAvg = parseNum(row.statistics_rating_avg ?? row.rating);
      const conversionRate = parseNum(row.conversion_rate ?? row.statistics_conversion_rate);
      const surveyType = String(row.type ?? "Survey").trim() || "Survey";

      return {
        externalId,
        cpiCents: Math.round(usdCents > 0 ? usdCents : fallbackCents),
        loiMinutes: Math.max(1, Math.round(parseNum(row.loi ?? row.loi_minutes) || 10)),
        ratingAvg: ratingAvg > 0 ? Math.min(5, Math.round(ratingAvg * 10) / 10) : null,
        ratingCount: Math.max(0, Math.round(parseNum(row.statistics_rating_count ?? row.rating_count))),
        conversionRate: conversionRate > 0 ? Math.min(100, Math.round(conversionRate)) : null,
        surveyType,
        top: String(row.top ?? "0") === "1" || row.top === true,
        href,
      };
    })
    .filter((s): s is LiveSurvey => s !== null)
    .sort((a, b) => (a.top === b.top ? b.cpiCents - a.cpiCents : a.top ? -1 : 1));
}

export async function fetchProviderSurveys(
  provider: ProviderDef,
  vars: { userId: number; ip: string; userAgent: string },
): Promise<LiveSurvey[]> {
  if (!provider.surveysUrl) return [];

  const templateVars: TemplateVars = {
    publisherId: provider.publisherId,
    userId: String(vars.userId),
    ip: encodeURIComponent(vars.ip),
    userAgent: encodeURIComponent(vars.userAgent),
    limit: String(provider.surveyLimit),
  };
  if (provider.entryHashMode !== "none") {
    templateVars.entryHash = digest(
      provider.entryHashMode,
      provider.secret,
      fill(provider.entryHashTemplate, { ...templateVars, secret: provider.secret }),
    );
  }

  const res = await fetch(fill(provider.surveysUrl, templateVars), {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`survey list API returned HTTP ${res.status}`);
  const data: unknown = await res.json().catch(() => null);
  if (!data || typeof data !== "object") throw new Error("survey list API returned invalid JSON");

  const root = data as Record<string, unknown>;
  const rows = Array.isArray(root.surveys)
    ? root.surveys
    : Array.isArray(root.data)
      ? root.data
      : Array.isArray(data)
        ? data
        : null;
  if (!rows) throw new Error("survey list API response has no surveys array");

  return parseProviderSurveyRows(rows);
}
