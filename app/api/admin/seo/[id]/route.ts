import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ id: string }>;

export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("seo");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const k of ["keyword", "title", "url"]) if (b[k] != null) data[k] = String(b[k]);
  if (b.metaDescription != null) data.metaDescription = String(b.metaDescription);
  if (b.indexed != null) data.indexed = !!b.indexed;
  try { await prisma.seoPage.update({ where: { id }, data }); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: "update failed" }, { status: 400 }); }
}

export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("seo");
  if (guard instanceof NextResponse) return guard;
  try { await prisma.seoPage.delete({ where: { id: Number((await params).id) } }); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: "delete failed" }, { status: 400 }); }
}
