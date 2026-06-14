import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { ptOf, trueCost, seoScore, slugify } from "@/lib/admin";

// GET /api/admin/cars — full catalogue mapped to the dashboard listing shape.
export async function GET() {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;

  const [models, leads] = await Promise.all([
    prisma.model.findMany({
      orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
      select: {
        id: true, name: true, slug: true, status: true, minPrice: true, years: true,
        description: true, metaTitle: true, featuredImage: true,
        brand: { select: { name: true, slug: true } }, bodyType: { select: { name: true } },
        trims: { select: { fuelType: true, isElectric: true, featuredImage: true } },
        _count: { select: { trims: true } },
      },
    }),
    prisma.lead.findMany({ select: { carRef: true } }),
  ]);

  const refs = leads.map((l) => (l.carRef || "").toLowerCase());
  const data = models.map((m) => {
    const key = `${m.brand.name} ${m.name}`.toLowerCase();
    const image = m.featuredImage || m.trims.find((t) => t.featuredImage)?.featuredImage || null;
    return {
      id: m.id, brand: m.brand.name, brandSlug: m.brand.slug, model: m.name, slug: m.slug, year: m.years[0] || 2025, image,
      body: m.bodyType?.name || "—", pt: ptOf(m.trims),
      price: m.minPrice || 0, tc: trueCost(m.minPrice), status: m.status.toLowerCase(),
      leads: refs.filter((r) => r && (r.includes(key) || r.includes(m.name.toLowerCase()))).length,
      seo: seoScore({ description: m.description, metaTitle: m.metaTitle, featuredImage: m.featuredImage, minPrice: m.minPrice, trimCount: m._count.trims }),
      rating: 4.5, trimsCount: m._count.trims, desc: m.description || "", meta: m.metaTitle || "",
    };
  });
  return NextResponse.json(data);
}

// POST /api/admin/cars — create a new model (find-or-create brand + body type).
export async function POST(req: NextRequest) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;

  const b = await req.json().catch(() => ({}));
  const brandName = String(b.brand || "").trim();
  const modelName = String(b.model || "").trim();
  if (!brandName || !modelName) return NextResponse.json({ error: "brand and model required" }, { status: 400 });

  const brandSlug = slugify(brandName);
  const brand = await prisma.brand.upsert({
    where: { slug: brandSlug },
    update: {},
    create: { id: (((await prisma.brand.aggregate({ _max: { id: true } }))._max.id) || 0) + 1, name: brandName, slug: brandSlug },
  });

  let bodyTypeId: number | null = null;
  if (b.body) {
    const bt = await prisma.bodyType.findFirst({ where: { name: { equals: String(b.body), mode: "insensitive" } } });
    bodyTypeId = bt?.id ?? null;
  }

  const nextId = (((await prisma.model.aggregate({ _max: { id: true } }))._max.id) || 0) + 1;
  const baseSlug = slugify(modelName);
  // ensure unique slug within brand
  let slug = baseSlug, i = 1;
  while (await prisma.model.findFirst({ where: { brandId: brand.id, slug } })) slug = `${baseSlug}-${i++}`;

  const price = Number(b.price) || null;
  const model = await prisma.model.create({
    data: {
      id: nextId, name: modelName, slug, brandId: brand.id, bodyTypeId,
      description: b.desc || null, metaTitle: b.meta || null,
      status: (String(b.status || "live").toUpperCase() as "LIVE" | "PAUSED" | "DRAFT"),
      minPrice: price, maxPrice: price, years: [Number(b.year) || 2025],
    },
  });
  return NextResponse.json({ ok: true, id: model.id });
}
