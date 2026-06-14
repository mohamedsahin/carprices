import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

// PATCH /api/admin/leads/[id] — update status (new | contacted | won | lost).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission("leads");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));
  const status = String(b.status || "").toLowerCase();
  if (!["new", "contacted", "won", "lost"].includes(status)) return NextResponse.json({ error: "bad status" }, { status: 400 });
  try {
    await prisma.lead.update({ where: { id }, data: { status } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "update failed" }, { status: 400 });
  }
}
