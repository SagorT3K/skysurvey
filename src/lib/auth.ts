import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const COOKIE_NAME = "ss_token";
const DEV_FALLBACK_SECRET = "dev-secret-change-me-local-only";

export type SessionPayload = { uid: number; role: string; tv: number };

function getJwtSecret(): string {
  const configured = (process.env.JWT_SECRET || "").trim();
  if (process.env.NODE_ENV === "production") {
    if (!configured || configured.length < 16 || configured.startsWith("change-me")) {
      throw new Error("JWT_SECRET must be set to a strong random string (16+ chars) in production.");
    }
    return configured;
  }
  return configured || DEV_FALLBACK_SECRET;
}

export function signToken(payload: SessionPayload): string {
  return jwt.sign(payload, getJwtSecret(), { algorithm: "HS256", expiresIn: "7d" });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
    if (!decoded || typeof decoded !== "object") return null;
    const obj = decoded as Partial<SessionPayload>;
    if (typeof obj.uid !== "number" || typeof obj.role !== "string") return null;
    return {
      uid: obj.uid,
      role: obj.role,
      tv: typeof obj.tv === "number" ? obj.tv : 0,
    };
  } catch {
    return null;
  }
}

function tokenVersionOf(session: SessionPayload): number {
  return typeof session.tv === "number" ? session.tv : 0;
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function getSessionUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { id: session.uid } });
  if (!user || !user.isActive) return null;
  if (user.tokenVersion !== tokenVersionOf(session)) return null;
  return user;
}

export async function startSession(user: { id: number; role: string; tokenVersion: number }) {
  await setSessionCookie(signToken({ uid: user.id, role: user.role, tv: user.tokenVersion }));
}

export async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

type HeaderReadable = { get(name: string): string | null };

/**
 * Extracts the client IP consistently across API routes and Server Components.
 * Prefers trusted proxy headers over client-appendable X-Forwarded-For hops.
 */
export function clientIpFromHeaders(hdrs: HeaderReadable): string {
  const flyClientIp = hdrs.get("fly-client-ip");
  if (flyClientIp && flyClientIp.trim()) return flyClientIp.trim();

  const realIp = hdrs.get("x-real-ip");
  if (realIp && realIp.trim()) return realIp.trim();

  const vercelFwd = hdrs.get("x-vercel-forwarded-for");
  if (vercelFwd) {
    const first = vercelFwd.split(",")[0]?.trim();
    if (first) return first;
  }

  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1];
  }

  return "local";
}

export function clientIp(req: Request): string {
  return clientIpFromHeaders(req.headers);
}

export function userAgent(req: Request): string {
  return req.headers.get("user-agent") || "";
}

export function isHeld(user: { heldUntil?: Date | null }): boolean {
  return !!user.heldUntil && user.heldUntil.getTime() > Date.now();
}

export function holdDurationLeft(user: { heldUntil?: Date | null }): string {
  if (!isHeld(user)) return "";
  const ms = (user.heldUntil as Date).getTime() - Date.now();
  const hours = Math.ceil(ms / (60 * 60 * 1000));
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.ceil(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}
