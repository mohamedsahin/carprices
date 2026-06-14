import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ id: string }>;

export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = (await params).id;
  const existing = await prisma.specDef.findUnique({ where: { id }, select: { builtin: true } });
  if (existing?.builtin) return NextResponse.json({ error: "built-in specs can't be edited" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (b.name != null) data.name = String(b.name);
  if ("unit" in b) data.unit = b.unit ? String(b.unit) : null;
  if (b.type != null && ["text", "number", "select", "boolean"].includes(b.type)) data.type = b.type;
  if ("options" in b) data.options = Array.isArray(b.options) ? b.options.map(String).filter(Boolean) : [];
  if ("group" in b) data.group = b.group ? String(b.group) : null;
  if ("featured" in b) data.featured = !!b.featured;
  if ("order" in b) data.order = Number(b.order) || 0;
  try {
    await prisma.specDef.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "update failed" }, { status: 400 }); }
}

export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = (await params).id;
  const existing = await prisma.specDef.findUnique({ where: { id }, select: { builtin: true } });
  if (existing?.builtin) return NextResponse.json({ error: "built-in specs can't be deleted" }, { status: 400 });
  try {
    await prisma.specDef.delete({ where: { id } }); // cascades values
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "delete failed" }, { status: 400 }); }
}
