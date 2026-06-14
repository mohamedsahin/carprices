import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ id: string }>;

export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (b.name != null) data.name = String(b.name);
  if (b.type != null && ["text", "number", "select", "boolean"].includes(b.type)) data.type = b.type;
  if ("options" in b) data.options = Array.isArray(b.options) ? b.options.map(String).filter(Boolean) : [];
  if ("showOnSite" in b) data.showOnSite = !!b.showOnSite;
  if ("order" in b) data.order = Number(b.order) || 0;
  try {
    await prisma.fieldDef.update({ where: { id: (await params).id }, data });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "update failed" }, { status: 400 }); }
}

export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  try {
    await prisma.fieldDef.delete({ where: { id: (await params).id } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "delete failed" }, { status: 400 }); }
}
