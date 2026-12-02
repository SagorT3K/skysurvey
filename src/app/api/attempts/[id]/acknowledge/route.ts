import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { addScore } from "@/lib/score";

const STAR_RE = /^[0-5]$/;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const attemptId = Number(id);
  if (!Number.isInteger(attemptId) || attemptId <= 0) {
    return NextResponse.json({ error: "Invalid attempt ID" }, { status: 400 });
  }

  const attempt = await prisma.surveyAttempt.findUnique({
    where: { id: attemptId },
    include: { survey: { select: { title: true } } },
  });
  if (!attempt || attempt.userId !== user.id) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const stars = Number(body?.stars ?? 0);
  if (!STAR_RE.test(String(stars))) {
    return NextResponse.json({ error: "stars must be 0-5" }, { status: 400 });
  }

  if (attempt.status !== "screenout" && attempt.status !== "completed") {
    return NextResponse.json({ error: "Attempt is not finished yet" }, { status: 409 });
  }
  const outcome = attempt.status === "screenout" ? "screenout" : "completed";

  const existing = await prisma.surveyRating.findUnique({
    where: { attemptId: attempt.id },
  });
  if (existing) {
    return NextResponse.json({ ok: true, outcome, alreadyAcknowledged: true });
  }

  await prisma.surveyRating.create({
    data: {
      attemptId: attempt.id,
      surveyId: attempt.surveyId,
      userId: user.id,
      outcome,
      stars,
    },
  });

  if (outcome === "screenout") {
    await addScore({
      userId: user.id,
      delta: -5,
      reason: "screenout",
      detail: `Survey #${attempt.surveyId} · ${attempt.survey.title}`,
    });
  }

  return NextResponse.json({ ok: true, outcome });
}
