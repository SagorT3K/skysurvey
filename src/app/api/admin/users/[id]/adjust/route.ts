import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { notify } from "@/lib/notify";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const coins = Number(body?.coins);
  const reason = String(body?.reason || "").trim().slice(0, 200);

  if (!Number.isInteger(coins) || coins === 0 || coins < -100000 || coins > 100000) {
    return NextResponse.json(
      { error: "coins must be a non-zero integer between -100,000 and 100,000" },
      { status: 400 },
    );
  }
  if (reason.length < 3) {
    return NextResponse.json(
      { error: "Please provide a short reason (at least 3 characters)" },
      { status: 400 },
    );
  }

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.coinTransaction.create({
      data: {
        userId: target.id,
        type: "admin_adjust",
        category: "adjustment",
        coins,
        description: reason,
      },
    }),
    prisma.activityLog.create({
      data: {
        userId: admin.id,
        event: "admin_action",
        detail: `adjusted ${coins > 0 ? `+${coins}` : coins} coins for user #${target.id} (${target.email}): ${reason}`,
      },
    }),
  ]);

  await notify({
    userId: target.id,
    type: "coins",
    title: coins > 0 ? `Balance credited +${coins} coins` : `Balance adjusted ${coins} coins`,
    body: reason,
  });

  return NextResponse.json({ ok: true, coins });
}
