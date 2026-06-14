import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const BASE = "https://carprices.ae";
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [brands, bodyTypes, models, articles] = await Promise.all([
    prisma.brand.findMany({ where: { models: { some: {} } }, select: { slug: true, updatedAt: true } }),
    prisma.bodyType.findMany({ where: { models: { some: {} } }, select: { slug: true } }),
    prisma.model.findMany({ where: { status: "LIVE" }, select: { slug: true, years: true, updatedAt: true, brand: { select: { slug: true } } } }),
    prisma.article.findMany({ where: { publishedAt: { not: null } }, select: { slug: true, type: true, updatedAt: true } }),
  ]);

  const urls: MetadataRoute.Sitemap = [];
  for (const s of ["", "/search-cars", "/compare", "/calculator", "/concierge", "/news", "/reviews"]) {
    urls.push({ url: `${BASE}${s}`, changeFrequency: "weekly", priority: s === "" ? 1 : 0.8 });
  }
  for (const b of brands) urls.push({ url: `${BASE}/brands/${b.slug}`, lastModified: b.updatedAt, changeFrequency: "weekly", priority: 0.8 });
  for (const bt of bodyTypes) urls.push({ url: `${BASE}/body-types/${bt.slug}`, changeFrequency: "weekly", priority: 0.7 });
  for (const m of models) if (m.years.length) urls.push({ url: `${BASE}/brands/${m.brand.slug}/${m.years[0]}/${m.slug}`, lastModified: m.updatedAt, changeFrequency: "weekly", priority: 0.7 });
  for (const a of articles) urls.push({ url: `${BASE}/${a.type === "review" ? "reviews" : "news"}/${a.slug}`, lastModified: a.updatedAt, changeFrequency: "monthly", priority: 0.6 });
  return urls;
}
