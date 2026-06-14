import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { getSiteConfig } from "@/lib/admin";

// GET /api/admin/config — branding + active promo banner.
export async function GET() {
  const guard = await requirePermission("branding");
  if (guard instanceof NextResponse) return guard;
  return NextResponse.json(await getSiteConfig());
}

// PUT /api/admin/config — update branding / banner.
export async function PUT(req: NextRequest) {
  const guard = await requirePermission("branding");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const k of ["accent", "accent600", "accent700", "accentGlow", "edges", "campLabel", "campCta", "campEmoji", "campHref"]) {
    if (b[k] != null) data[k] = String(b[k]);
  }
  if (b.campActive != null) data.campActive = !!b.campActive;
  const c = await prisma.siteConfig.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  return NextResponse.json({ ok: true, config: c });
}
