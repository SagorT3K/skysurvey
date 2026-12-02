import { NextResponse } from "next/server";
import { clientIp, requireAdmin, userAgent } from "@/lib/auth";
import { fetchProviderSurveys, getProvider } from "@/lib/providers";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { provider?: string } | null;
  const key = String(body?.provider || "cpx").trim().toLowerCase();
  const provider = getProvider(key);
  if (!provider) {
    return NextResponse.json({ error: `Provider "${key}" is not configured` }, { status: 404 });
  }
  if (!provider.surveysUrl) {
    return NextResponse.json(
      { ok: true, count: 0, latencyMs: 0, note: "Provider has no SURVEYS_URL configured (wall mode only)." },
    );
  }

  const startedAt = Date.now();
  try {
    const surveys = await fetchProviderSurveys(provider, {
      userId: admin.id,
      ip: clientIp(req) === "local" ? "8.8.8.8" : clientIp(req),
      userAgent: userAgent(req) || "SkySurveyAdminProbe/1.0",
    });
    return NextResponse.json({
      ok: true,
      count: surveys.length,
      latencyMs: Date.now() - startedAt,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        count: 0,
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : "Probe failed",
      },
      { status: 502 },
    );
  }
}
