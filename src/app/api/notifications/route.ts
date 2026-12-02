import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const PAGE_SIZE = 20;

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role === "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const filter = req.nextUrl.searchParams.get("filter") === "unread" ? "unread" : "all";
  const beforeParam = req.nextUrl.searchParams.get("before");
  const before = beforeParam ? Number.parseInt(beforeParam, 10) : NaN;

  const [entries, unread] = await Promise.all([
    prisma.notification.findMany({
      where: {
        userId: user.id,
        ...(filter === "unread" ? { read: false } : {}),
        ...(Number.isInteger(before) ? { id: { lt: before } } : {}),
      },
      orderBy: { id: "desc" },
      take: PAGE_SIZE,
    }),
    prisma.notification.count({ where: { userId: user.id, read: false } }),
  ]);

  return NextResponse.json({ entries, unread });
}

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Notification id required" }, { status: 400 });
  }

  await prisma.notification.updateMany({
    where: { id, userId: user.id, read: false },
    data: { read: true },
  });

  const unread = await prisma.notification.count({ where: { userId: user.id, read: false } });
  return NextResponse.json({ ok: true, unread });
}
