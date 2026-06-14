import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import type { Prisma } from "@prisma/client";

// Pure formatting helpers live in lib/format (client-safe). Re-exported here so
// existing `import { img, formatAED, modelHref, stripHtml } from "@/lib/cars"`
// keeps working in server code.
export { img, stripHtml, formatAED, modelHref } from "@/lib/format";

// ----------------------------- listing / search -----------------------------

export interface CarFilters {
  brand?: string;        // brand slug (single)
  body?: string;         // body type slug(s), comma-separated → multi-select
  fuel?: string;         // fuel value(s), comma-separated → multi-select
  transmission?: string; // Automatic | Manual
  minPrice?: number;
  maxPrice?: number;
  year?: number;
  seats?: number;        // minimum seats
  segment?: string;      // electric | luxury | offroad | fuelEfficient | spacious | premiumLuxury
  q?: string;            // free-text (brand/model name)
  sort?: string;         // price-asc | price-desc | newest | popular
  page?: number;
}

const csv = (v?: string) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

const PAGE_SIZE = 24;

const SEGMENT_FIELD: Record<string, keyof Prisma.TrimWhereInput> = {
  electric: "isElectric",
  luxury: "isLuxury",
  premiumLuxury: "isPremiumLuxury",
  offroad: "isOffRoad",
  fuelEfficient: "isFuelEfficient",
  spacious: "isSpacious",
};

function trimWhere(f: CarFilters): Prisma.TrimWhereInput {
  const w: Prisma.TrimWhereInput = {};
  const fuels = csv(f.fuel);
  if (fuels.length) w.fuelType = { in: fuels };
  if (f.transmission) w.transmission = { contains: f.transmission, mode: "insensitive" };
  if (f.year) w.year = f.year;
  if (f.segment && SEGMENT_FIELD[f.segment]) (w as Record<string, unknown>)[SEGMENT_FIELD[f.segment]] = true;
  if (f.seats) w.seatingCapacity = { contains: String(f.seats) };
  return w;
}

export function buildModelWhere(f: CarFilters): Prisma.ModelWhereInput {
  const where: Prisma.ModelWhereInput = { status: "LIVE" }; // public sees only live listings
  const AND: Prisma.ModelWhereInput[] = [];

  const brands = csv(f.brand);
  if (brands.length) where.brand = { slug: { in: brands } };
  const bodies = csv(f.body);
  if (bodies.length) where.bodyType = { slug: { in: bodies } };
  if (f.minPrice != null) AND.push({ maxPrice: { gte: f.minPrice } });
  if (f.maxPrice != null) AND.push({ minPrice: { lte: f.maxPrice } });
  if (f.q) {
    AND.push({
      OR: [
        { name: { contains: f.q, mode: "insensitive" } },
        { brand: { name: { contains: f.q, mode: "insensitive" } } },
      ],
    });
  }
  const tw = trimWhere(f);
  if (Object.keys(tw).length) where.trims = { some: tw };
  if (AND.length) where.AND = AND;
  return where;
}

function orderBy(sort?: string): Prisma.ModelOrderByWithRelationInput[] {
  const newest: Prisma.ModelOrderByWithRelationInput = { latestYear: { sort: "desc", nulls: "last" } };
  switch (sort) {
    case "price-asc": return [{ minPrice: "asc" }, newest];
    case "price-desc": return [{ maxPrice: "desc" }, newest];
    case "popular": return [{ isFeatured: "desc" }, newest, { name: "asc" }];
    default: return [newest, { isFeatured: "desc" }, { name: "asc" }]; // newest model year first
  }
}

export async function listModels(f: CarFilters) {
  const where = buildModelWhere(f);
  const page = Math.max(1, f.page ?? 1);
  const [total, models] = await Promise.all([
    prisma.model.count({ where }),
    prisma.model.findMany({
      where,
      orderBy: orderBy(f.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true, name: true, slug: true, featuredImage: true,
        minPrice: true, maxPrice: true, years: true, latestYear: true,
        brand: { select: { name: true, slug: true } },
        bodyType: { select: { name: true, slug: true } },
        // flagship-first: the card is fronted by the high trim (image + headline specs)
        trims: {
          orderBy: [{ highTrim: "desc" }, { year: "desc" }, { price: "desc" }],
          take: 6,
          select: { featuredImage: true, fuelType: true, power: true, seatingCapacity: true, isElectric: true, highTrim: true },
        },
      },
    }),
  ]);
  return { total, page, pageSize: PAGE_SIZE, pages: Math.ceil(total / PAGE_SIZE), models };
}

export type CarCardModel = Awaited<ReturnType<typeof listModels>>["models"][number];

// ----------------------------- facets (filter UI) -----------------------------

// Facets are global (independent of the active filter combo). Cache them so they
// compute once an hour instead of on every distinct filtered URL.
export const getFacets = unstable_cache(_getFacets, ["facets-v1"], { revalidate: 3600 });
async function _getFacets() {
  const [brands, bodyTypes, fuelGroups, priceAgg] = await Promise.all([
    prisma.brand.findMany({
      where: { models: { some: {} } },
      select: { name: true, slug: true, _count: { select: { models: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.bodyType.findMany({
      where: { models: { some: {} } },
      select: { name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.trim.groupBy({ by: ["fuelType"], _count: true, where: { fuelType: { not: null } } }),
    prisma.model.aggregate({ _min: { minPrice: true }, _max: { maxPrice: true } }),
  ]);
  const fuels = fuelGroups
    .filter((g) => g.fuelType)
    .sort((a, b) => b._count - a._count)
    .map((g) => g.fuelType as string);
  return {
    brands,
    bodyTypes,
    fuels,
    priceMin: priceAgg._min.minPrice ?? 0,
    priceMax: priceAgg._max.maxPrice ?? 1000000,
  };
}

// ----------------------------- detail -----------------------------

export async function getModelDetail(brandSlug: string, modelSlug: string) {
  const model = await prisma.model.findFirst({
    where: { slug: modelSlug, brand: { slug: brandSlug }, status: "LIVE" },
    include: {
      brand: true,
      bodyType: true,
      trims: { orderBy: [{ year: "desc" }, { price: "asc" }] },
    },
  });
  return model;
}

export async function getBrand(slug: string) {
  return prisma.brand.findUnique({ where: { slug } });
}

export async function getBodyType(slug: string) {
  return prisma.bodyType.findUnique({ where: { slug } });
}

export async function getTrimDetail(brandSlug: string, modelSlug: string, trimSlug: string) {
  return prisma.trim.findFirst({
    where: { slug: trimSlug, model: { slug: modelSlug, brand: { slug: brandSlug } } },
    include: {
      bodyType: true,
      model: { include: { brand: true, trims: { orderBy: [{ year: "desc" }, { price: "asc" }] } } },
      customSpecs: { include: { specDef: true } },
      customFeatures: { include: { featureDef: true } },
      customFields: { where: { fieldDef: { showOnSite: true } }, include: { fieldDef: true } },
    },
  });
}

export const topBrands = unstable_cache(
  async (take = 16) =>
    prisma.brand.findMany({
      where: { models: { some: {} } },
      orderBy: [{ isPopular: "desc" }, { models: { _count: "desc" } }],
      take,
      select: { name: true, slug: true, logoUrl: true, _count: { select: { models: true } } },
    }),
  ["top-brands-v1"],
  { revalidate: 3600 },
);

export async function featuredModels(take = 8) {
  const r = await listModels({ sort: "popular" });
  return r.models.slice(0, take);
}

export async function allBrandSlugs() {
  return (await prisma.brand.findMany({ where: { models: { some: {} } }, select: { slug: true } })).map((b) => b.slug);
}
export async function allBodyTypeSlugs() {
  return (await prisma.bodyType.findMany({ where: { models: { some: {} } }, select: { slug: true } })).map((b) => b.slug);
}

/** Distinct model paths for static generation / sitemaps. */
export async function allModelPaths(take?: number) {
  const models = await prisma.model.findMany({
    where: { status: "LIVE" },
    select: { slug: true, years: true, brand: { select: { slug: true } } },
    orderBy: { isFeatured: "desc" },
    ...(take ? { take } : {}),
  });
  return models
    .filter((m) => m.years.length)
    .map((m) => ({ brand: m.brand.slug, year: String(m.years[0]), model: m.slug }));
}
