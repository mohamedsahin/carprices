import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

// re-derive Model.latestYear from each model's max trim year (used after bulk year ops)
async function recomputeLatestYears() {
  await prisma.$executeRawUnsafe(`UPDATE "Model" m SET "latestYear" = sub.my FROM (SELECT "modelId", MAX(year) AS my FROM "Trim" WHERE year IS NOT NULL GROUP BY "modelId") sub WHERE m.id = sub."modelId"`);
  await prisma.$executeRawUnsafe(`UPDATE "Model" SET "latestYear" = NULL WHERE id NOT IN (SELECT DISTINCT "modelId" FROM "Trim" WHERE year IS NOT NULL)`);
}

// PATCH /api/admin/years { from, to } — re-year all trims + model year arrays.
export async function PATCH(req: NextRequest) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  const from = Number(b.from), to = Number(b.to);
  if (!from || !to || from === to) return NextResponse.json({ error: "valid from/to required" }, { status: 400 });

  await prisma.trim.updateMany({ where: { year: from }, data: { year: to } });
  const models = await prisma.model.findMany({ where: { years: { has: from } }, select: { id: true, years: true } });
  for (const m of models) {
    const years = Array.from(new Set(m.years.map((y) => (y === from ? to : y)))).sort((a, b) => b - a);
    await prisma.model.update({ where: { id: m.id }, data: { years } });
  }
  await recomputeLatestYears();
  return NextResponse.json({ ok: true, models: models.length });
}

// DELETE /api/admin/years?year=YYYY — remove that year (trims + from model arrays).
export async function DELETE(req: NextRequest) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const year = Number(req.nextUrl.searchParams.get("year"));
  if (!year) return NextResponse.json({ error: "year required" }, { status: 400 });

  await prisma.trim.deleteMany({ where: { year } });
  const models = await prisma.model.findMany({ where: { years: { has: year } }, select: { id: true, years: true } });
  for (const m of models) {
    await prisma.model.update({ where: { id: m.id }, data: { years: m.years.filter((y) => y !== year) } });
  }
  await recomputeLatestYears();
  return NextResponse.json({ ok: true, models: models.length });
}
