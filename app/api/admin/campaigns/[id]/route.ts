import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ id: string }>;

export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("campaigns");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const k of ["name", "status", "banner", "cta", "color"]) if (b[k] != null) data[k] = String(b[k]);
  if (Array.isArray(b.channels)) data.channels = b.channels.map(String);
  for (const k of ["budget", "spent"]) if (b[k] != null) data[k] = Number(b[k]) || 0;
  for (const k of ["impressions", "clicks", "leads"]) if (b[k] != null) data[k] = Math.round(Number(b[k]) || 0);
  if (b.startsAt != null) data.startsAt = b.startsAt ? new Date(b.startsAt) : null;
  if (b.endsAt != null) data.endsAt = b.endsAt ? new Date(b.endsAt) : null;
  try { await prisma.campaign.update({ where: { id }, data }); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: "update failed" }, { status: 400 }); }
}

export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("campaigns");
  if (guard instanceof NextResponse) return guard;
  try { await prisma.campaign.delete({ where: { id: Number((await params).id) } }); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: "delete failed" }, { status: 400 }); }
}
