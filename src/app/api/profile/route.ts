import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isHeld } from "@/lib/auth";
import { DEMOGRAPHIC_OPTIONS } from "@/lib/demographics";
import { isValidCountryCode } from "@/lib/countries";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ ok: true, options: DEMOGRAPHIC_OPTIONS });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (isHeld(user)) {
    return NextResponse.json(
      { error: "Your account is on hold — profile editing is paused." },
      { status: 403 },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Profile fields object required" }, { status: 400 });
  }

  const data: Record<string, string> = {};
  for (const [key, allowed] of Object.entries(DEMOGRAPHIC_OPTIONS)) {
    if (typeof body[key] === "string") {
      const value = (body[key] as string).trim();
      if (!allowed.includes(value)) {
        return NextResponse.json({ error: `Invalid value for ${key}` }, { status: 400 });
      }
      data[key] = value;
    }
  }

  if (typeof body.username === "string") {
    const name = body.username.trim().slice(0, 40);
    if (name.length >= 2) data.username = name;
  }

  if (typeof body.state === "string") {
    data.state = body.state.trim().slice(0, 60);
  }

  if (!user.country && typeof body.country === "string") {
    const c = body.country.trim();
    if (isValidCountryCode(c)) data.country = c;
  }

  await prisma.user.update({ where: { id: user.id }, data });
  return NextResponse.json({ ok: true });
}
