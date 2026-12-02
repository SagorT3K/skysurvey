import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { addScore } from "@/lib/score";
import { notify } from "@/lib/notify";
import { sendMail } from "@/lib/mailer";
import { methodLabel } from "@/lib/redeem";
import { redeemPaidEmail, redeemRejectedEmail } from "@/lib/emails";

const ACTIONS = ["paid", "reject"] as const;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const redeemId = Number(id);
  if (!Number.isInteger(redeemId) || redeemId <= 0) {
    return NextResponse.json({ error: "Invalid redeem id" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");
  const note = String(body?.note || "").trim().slice(0, 300);
  if (!ACTIONS.includes(action as (typeof ACTIONS)[number])) {
    return NextResponse.json({ error: "action must be paid | reject" }, { status: 400 });
  }

  const nextStatus = action === "paid" ? "paid" : "rejected";

  const outcome = await prisma.$transaction(async (tx) => {
    const existing = await tx.redeemRequest.findUnique({
      where: { id: redeemId },
      include: { user: { select: { id: true, email: true, referredById: true } } },
    });
    if (!existing) return { state: "not_found" as const };
    if (existing.status !== "pending" && existing.status !== "approved") {
      return { state: "already_processed" as const, currentStatus: existing.status };
    }

    const updated = await tx.redeemRequest.updateMany({
      where: { id: redeemId, status: { in: ["pending", "approved"] } },
      data: { status: nextStatus, adminNote: note, processedAt: new Date() },
    });
    if (updated.count === 0) {
      return { state: "already_processed" as const, currentStatus: existing.status };
    }

    if (action === "reject") {
      await tx.coinTransaction.create({
        data: {
          userId: existing.userId,
          type: "reversal",
          category: "redeem_refund",
          coins: existing.coins,
          description: `Redeem request #${existing.id} rejected`,
        },
      });
    }

    await tx.activityLog.create({
      data: {
        userId: admin.id,
        event: "admin_action",
        detail: `redeem #${existing.id} ${action} (user ${existing.userId}, ${existing.coins} coins)`,
      },
    });

    return { state: "ok" as const, redeem: existing };
  });

  if (outcome.state === "not_found") {
    return NextResponse.json({ error: "Redeem request not found" }, { status: 404 });
  }
  if (outcome.state === "already_processed") {
    return NextResponse.json(
      { error: `Already ${outcome.currentStatus}` },
      { status: 409 },
    );
  }

  const { redeem } = outcome;
  const amountUsd = `$${(redeem.amountCents / 100).toFixed(2)}`;
  const friendlyMethod = methodLabel(redeem.method);

  if (action === "paid") {
    await addScore({
      userId: redeem.userId,
      delta: 5,
      reason: "redemption",
      detail: `Redeem request #${redeem.id} released`,
    });

    if (redeem.method.startsWith("giftcard_")) {
      await notify({
        userId: redeem.userId,
        type: "voucher",
        title: `Your ${amountUsd} gift card was released`,
        body: `${friendlyMethod} was sent to ${redeem.destination}.${note ? ` Note: ${note}` : ""}`,
      });
    } else {
      await notify({
        userId: redeem.userId,
        type: "payout",
        title: `Payment of ${amountUsd} sent`,
        body: `Sent via ${friendlyMethod} to ${redeem.destination}.`,
      });
    }

    const paidCount = await prisma.redeemRequest.count({
      where: { userId: redeem.userId, status: "paid" },
    });
    if (paidCount === 1 && redeem.user.referredById) {
      await addScore({
        userId: redeem.user.referredById,
        delta: 5,
        reason: "referral_first_redeem",
        detail: `Referred user ${redeem.userId} completed their first redemption`,
      });
      await notify({
        userId: redeem.user.referredById,
        type: "referral",
        title: "Referral trust bonus earned",
        body: "Someone you invited completed their first paid redemption (+5 trust score).",
      });
    }

    const emailMsg = redeemPaidEmail({ methodLabel: friendlyMethod, amountUsd, note });
    await sendMail({
      to: redeem.user.email,
      subject: `Your ${amountUsd} ${friendlyMethod} reward is ready`,
      text: emailMsg.text,
      html: emailMsg.html,
    }).catch(() => {});
  } else {
    await notify({
      userId: redeem.userId,
      type: "payout",
      title: "Redeem request rejected & refunded",
      body: `Request #${redeem.id} was rejected and ${redeem.coins} coins were refunded.${note ? ` Reason: ${note}` : ""}`,
    });

    const emailMsg = redeemRejectedEmail({
      coins: redeem.coins,
      methodLabel: friendlyMethod,
      note,
    });
    await sendMail({
      to: redeem.user.email,
      subject: "Your SkySurvey redemption was refunded",
      text: emailMsg.text,
      html: emailMsg.html,
    }).catch(() => {});
  }

  return NextResponse.json({ ok: true, status: nextStatus });
}
