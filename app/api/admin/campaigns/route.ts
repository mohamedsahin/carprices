import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  const guard = await requirePermission("campaigns");
  if (guard instanceof NextResponse) return guard;
  return NextResponse.json(await prisma.campaign.findMany({ orderBy: { createdAt: "desc" } }));
}

export async function POST(req: NextRequest) {
  const guard = await requirePermission("campaigns");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  if (!b.name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const c = await prisma.campaign.create({
    data: {
      name: String(b.name), banner: b.banner ? String(b.banner) : null, cta: b.cta ? String(b.cta) : null,
      color: b.color ? String(b.color) : "#2e9bff",
      channels: Array.isArray(b.channels) ? b.channels.map(String) : [],
      status: String(b.status || "active"),
      budget: Number(b.budget) || 0, spent: Number(b.spent) || 0,
      impressions: Number(b.impressions) || 0, clicks: Number(b.clicks) || 0, leads: Number(b.leads) || 0,
      startsAt: b.startsAt ? new Date(b.startsAt) : null, endsAt: b.endsAt ? new Date(b.endsAt) : null,
    },
  });
  return NextResponse.json({ ok: true, id: c.id });
}
