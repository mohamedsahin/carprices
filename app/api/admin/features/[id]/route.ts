import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ id: string }>;

export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = (await params).id;
  const existing = await prisma.featureDef.findUnique({ where: { id }, select: { builtin: true } });
  if (existing?.builtin) return NextResponse.json({ error: "built-in features can't be edited" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (b.name != null) data.name = String(b.name);
  if ("group" in b) data.group = b.group ? String(b.group) : null;
  if ("order" in b) data.order = Number(b.order) || 0;
  try {
    await prisma.featureDef.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "update failed" }, { status: 400 }); }
}

export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = (await params).id;
  const existing = await prisma.featureDef.findUnique({ where: { id }, select: { builtin: true } });
  if (existing?.builtin) return NextResponse.json({ error: "built-in features can't be deleted" }, { status: 400 });
  try {
    await prisma.featureDef.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "delete failed" }, { status: 400 }); }
}
