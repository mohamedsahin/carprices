import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { slugify } from "@/lib/admin";

async function uniqueSlug(name: string) {
  const base = slugify(name) || "field";
  let slug = base, i = 1;
  while (await prisma.fieldDef.findUnique({ where: { slug } })) slug = `${base}-${i++}`;
  return slug;
}

export async function GET() {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const rows = await prisma.fieldDef.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: { _count: { select: { values: true } } },
  });
  return NextResponse.json(rows.map((r) => ({ ...r, used: r._count.values })));
}

export async function POST(req: NextRequest) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const f = await prisma.fieldDef.create({
    data: {
      name, slug: await uniqueSlug(name),
      type: ["text", "number", "select", "boolean"].includes(b.type) ? b.type : "text",
      options: Array.isArray(b.options) ? b.options.map(String).filter(Boolean) : [],
      showOnSite: b.showOnSite == null ? true : !!b.showOnSite,
      order: Number(b.order) || 0,
    },
  });
  return NextResponse.json({ ok: true, id: f.id });
}
