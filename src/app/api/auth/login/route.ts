import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { startSession, clientIp, userAgent } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

// Precomputed dummy hash used when email does not exist so timing matches real bcrypt compares.
const DUMMY_HASH = "$2a$10$CwTycUXWue0Thq9StjUM0uJ8uT8cM6u1jN1eO1h0d1lH0dH0dH0dK";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.email || !body?.password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const email = String(body.email).trim().toLowerCase();
  const password = String(body.password);
  const ip = clientIp(req);

  const rlIp = checkRateLimit(`login:ip:${ip}`, { limit: 20, windowMs: 15 * 60 * 1000 });
  const rlAcct = checkRateLimit(`login:acct:${ip}:${email}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!rlIp.allowed || !rlAcct.allowed) {
    const retry = Math.max(rlIp.retryAfterSec, rlAcct.retryAfterSec);
    return NextResponse.json(
      { error: `Too many sign-in attempts. Please wait ${retry}s and try again.` },
      { status: 429, headers: { "Retry-After": String(retry) } },
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = user
    ? await bcrypt.compare(password, user.passwordHash)
    : await bcrypt.compare(password, DUMMY_HASH).then(() => false);

  if (!user || !passwordOk) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }
  if (!user.isActive) {
    return NextResponse.json({ error: "This account has been suspended" }, { status: 403 });
  }

  await prisma.activityLog.create({
    data: { userId: user.id, event: "login", ip, userAgent: userAgent(req) },
  });

  await startSession(user);
  return NextResponse.json({ ok: true, role: user.role });
}
