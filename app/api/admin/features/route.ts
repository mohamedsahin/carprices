import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { slugify } from "@/lib/admin";

async function uniqueSlug(name: string) {
  const base = slugify(name) || "feature";
  let slug = base, i = 1;
  while (await prisma.featureDef.findUnique({ where: { slug } })) slug = `${base}-${i++}`;
  return slug;
}

export async function GET() {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const rows = await prisma.featureDef.findMany({
    orderBy: [{ order: "asc" }, { group: "asc" }, { name: "asc" }],
    include: { _count: { select: { trims: true } } },
  });
  // built-ins map to a Trim boolean column → count trims where true via one aggregate query
  const flags = rows.filter((r) => r.flag && /^[a-zA-Z0-9_]+$/.test(r.flag)).map((r) => r.flag as string);
  let usage: Record<string, number> = {};
  if (flags.length) {
    const expr = flags.map((f) => `count(*) FILTER (WHERE "${f}")::int as "${f}"`).join(", ");
    const res = await prisma.$queryRawUnsafe<Record<string, number>[]>(`SELECT ${expr} FROM "Trim"`);
    usage = res[0] || {};
  }
  return NextResponse.json(rows.map((r) => ({ ...r, used: r.flag ? usage[r.flag] || 0 : r._count.trims })));
}

export async function POST(req: NextRequest) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const f = await prisma.featureDef.create({
    data: { name, slug: await uniqueSlug(name), group: b.group ? String(b.group) : null, order: Number(b.order) || 0 },
  });
  return NextResponse.json({ ok: true, id: f.id });
}
