import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const ALLOWED_TYPES = new Set(["survey", "bonus", "referral", "redeem", "reversal", "admin_adjust"]);

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role === "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const beforeParam = req.nextUrl.searchParams.get("before");
  const before = beforeParam ? Number.parseInt(beforeParam, 10) : NaN;
  const typeParam = (req.nextUrl.searchParams.get("type") || "").trim();

  const entries = await prisma.coinTransaction.findMany({
    where: {
      userId: user.id,
      ...(ALLOWED_TYPES.has(typeParam) ? { type: typeParam } : {}),
      ...(Number.isInteger(before) ? { id: { lt: before } } : {}),
    },
    orderBy: { id: "desc" },
    take: PAGE_SIZE,
    select: {
      id: true,
      type: true,
      category: true,
      coins: true,
      description: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    entries: entries.map((e) => ({
      ...e,
      createdAt: e.createdAt.toISOString(),
    })),
  });
}
