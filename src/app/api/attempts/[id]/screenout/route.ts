import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { demoSurveysAllowed } from "@/lib/providers";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const attemptId = Number(id);
  if (!Number.isInteger(attemptId) || attemptId <= 0) {
    return NextResponse.json({ error: "Invalid attempt ID" }, { status: 400 });
  }

  const attempt = await prisma.surveyAttempt.findUnique({
    where: { id: attemptId },
    include: { survey: { select: { provider: true } } },
  });
  if (!attempt || attempt.userId !== user.id) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }
  if (attempt.survey.provider !== "mock" || !demoSurveysAllowed()) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (attempt.status !== "started") {
    return NextResponse.json({ error: "Attempt already finished" }, { status: 409 });
  }

  await prisma.surveyAttempt.update({
    where: { id: attempt.id },
    data: { status: "screenout", completedAt: new Date() },
  });

  await prisma.activityLog.create({
    data: {
      userId: user.id,
      event: "survey_screenout",
      detail: `attempt=${attempt.id} survey=${attempt.surveyId}`,
    },
  });

  return NextResponse.json({ ok: true, redirect: `/feedback/${attempt.id}` });
}
