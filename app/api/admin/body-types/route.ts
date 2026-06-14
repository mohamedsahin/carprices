import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

// GET /api/admin/body-types — id + name list for editor dropdowns.
export async function GET() {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const rows = await prisma.bodyType.findMany({
    select: { id: true, name: true, _count: { select: { trims: true } } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(rows.map((r) => ({ id: r.id, name: r.name, trims: r._count.trims })));
}
