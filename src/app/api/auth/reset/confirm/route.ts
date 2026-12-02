import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { startSession, clientIp, userAgent } from "@/lib/auth";
import { sendMail } from "@/lib/mailer";
import { notify } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";
import { codeMatches } from "@/lib/signup-verify";
import { passwordChangedEmail } from "@/lib/password-reset";

const MAX_VERIFY_ATTEMPTS = 5;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = checkRateLimit(`reset-confirm:ip:${ip}`, { limit: 20, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Wait ${rl.retryAfterSec}s.` },
      { status: 429 },
    );
  }

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const code = String(body?.code || "").trim();
  const password = String(body?.password || "");

  if (!email || !code) {
    return NextResponse.json({ error: "Email and code are required" }, { status: 400 });
  }
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Enter the 6-digit code from the email" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters" },
      { status: 400 },
    );
  }
  if (password.length > 128) {
    return NextResponse.json(
      { error: "Password cannot exceed 128 characters" },
      { status: 400 },
    );
  }

  const [user, reset] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.passwordReset.findUnique({ where: { email } }),
  ]);
  if (!user || !reset) {
    return NextResponse.json(
      { error: "No reset in progress for this email. Request a new code." },
      { status: 400 },
    );
  }
  if (!user.isActive) {
    return NextResponse.json(
      { error: "This account has been suspended. Please contact support." },
      { status: 403 },
    );
  }
  if (reset.expiresAt.getTime() < Date.now()) {
    await prisma.passwordReset.delete({ where: { email } }).catch(() => null);
    return NextResponse.json(
      { error: "The code expired. Request a new one." },
      { status: 410 },
    );
  }
  if (reset.attempts >= MAX_VERIFY_ATTEMPTS) {
    return NextResponse.json(
      { error: "Too many wrong attempts. Request a new code." },
      { status: 429 },
    );
  }
  if (!codeMatches(email, code, reset.codeHash)) {
    await prisma.passwordReset.update({
      where: { email },
      data: { attempts: { increment: 1 } },
    });
    const left = MAX_VERIFY_ATTEMPTS - (reset.attempts + 1);
    return NextResponse.json(
      { error: left > 0 ? `Incorrect code. ${left} attempt(s) left.` : "Incorrect code." },
      { status: 400 },
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      tokenVersion: { increment: 1 },
    },
  });
  await prisma.passwordReset.delete({ where: { email } }).catch(() => null);

  await prisma.activityLog.create({
    data: { userId: user.id, event: "password_reset", detail: "email code verified", ip, userAgent: userAgent(req) },
  });
  await notify({
    userId: user.id,
    type: "system",
    title: "Your password was changed",
    body: "If this was not you, contact support straight away.",
  });

  const notice = passwordChangedEmail();
  await sendMail({
    to: email,
    subject: "Your SkySurvey password was changed",
    text: notice.text,
    html: notice.html,
  });

  await startSession(updated);
  return NextResponse.json({ ok: true, role: updated.role });
}
