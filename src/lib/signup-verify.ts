import crypto from "node:crypto";
import { promises as dns } from "node:dns";
export { verificationEmail } from "./emails";

export function newCode() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashCode(email: string, code: string) {
  const secret =
    process.env.VERIFY_CODE_SECRET || process.env.JWT_SECRET || "dev-secret-change-me";
  return crypto
    .createHash("sha256")
    .update(`${secret}:${email.trim().toLowerCase()}:${code}`)
    .digest("hex");
}

export function codeMatches(email: string, code: string, storedHash: string) {
  const a = Buffer.from(hashCode(email, code));
  const b = Buffer.from(storedHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "sharklasers.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "trashmail.com",
  "yopmail.com",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
  "mailnesia.com",
  "spam4.me",
]);

const mxCache = new Map<string, boolean>();

export async function domainAcceptsMail(email: string) {
  const domain = email.split("@")[1]?.toLowerCase().trim() ?? "";
  if (!domain) return false;
  if (DISPOSABLE_DOMAINS.has(domain)) return false;

  const cached = mxCache.get(domain);
  if (cached !== undefined) return cached;

  try {
    const records = await dns.resolveMx(domain);
    const ok = records.length > 0;
    mxCache.set(domain, ok);
    return ok;
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    const noMailRecords = code === "ENOTFOUND" || code === "ENODATA";
    if (noMailRecords) mxCache.set(domain, false);
    else console.warn(`[signup] MX lookup for ${domain} failed (${code}) — allowing it`);
    return !noMailRecords;
  }
}
