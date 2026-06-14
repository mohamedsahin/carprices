import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { slugify } from "@/lib/admin";

async function uniqueSlug(name: string) {
  const base = slugify(name) || "spec";
  let slug = base, i = 1;
  while (await prisma.specDef.findUnique({ where: { slug } })) slug = `${base}-${i++}`;
  return slug;
}

// GET /api/admin/specs — list spec definitions (with live usage counts).
export async function GET() {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const rows = await prisma.specDef.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: { _count: { select: { values: true } } },
  });
  // built-ins map to a Trim column → count non-null values via one aggregate query
  const cols = rows.filter((r) => r.column && /^[a-zA-Z0-9_]+$/.test(r.column)).map((r) => r.column as string);
  let usage: Record<string, number> = {};
  if (cols.length) {
    const expr = cols.map((c) => `count("${c}")::int as "${c}"`).join(", ");
    const res = await prisma.$queryRawUnsafe<Record<string, number>[]>(`SELECT ${expr} FROM "Trim"`);
    usage = res[0] || {};
  }
  return NextResponse.json(rows.map((r) => ({ ...r, used: r.column ? usage[r.column] || 0 : r._count.values })));
}

// POST /api/admin/specs — create a spec definition.
export async function POST(req: NextRequest) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const spec = await prisma.specDef.create({
    data: {
      name, slug: await uniqueSlug(name),
      unit: b.unit ? String(b.unit) : null,
      type: ["text", "number", "select", "boolean"].includes(b.type) ? b.type : "text",
      options: Array.isArray(b.options) ? b.options.map(String).filter(Boolean) : [],
      group: b.group ? String(b.group) : null,
      featured: !!b.featured,
      order: Number(b.order) || 0,
    },
  });
  return NextResponse.json({ ok: true, id: spec.id });
}
