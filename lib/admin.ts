// Shared helpers for the admin dashboard APIs.
import { prisma } from "./prisma";

/** Single-row site config (branding + active promo banner); created on first read. */
export async function getSiteConfig() {
  let c = await prisma.siteConfig.findUnique({ where: { id: 1 } });
  if (!c) c = await prisma.siteConfig.create({ data: { id: 1 } });
  return c;
}

export const ptOf = (trims: { fuelType?: string | null; isElectric?: boolean }[]): "ice" | "hybrid" | "ev" => {
  const ev = trims.some((t) => t.isElectric || /electric/i.test(t.fuelType || ""));
  const hy = trims.some((t) => /hybrid/i.test(t.fuelType || ""));
  return hy ? "hybrid" : ev ? "ev" : "ice";
};

// rough "true cost / month" (loan EMI on 80% over 4y @5%)
export const trueCost = (p?: number | null): number => {
  if (!p || p <= 0) return 0;
  const P = p * 0.8, r = 0.05 / 12, n = 48;
  return Math.round((P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
};

// completeness-based SEO score (0–100)
export function seoScore(m: { description?: string | null; metaTitle?: string | null; featuredImage?: string | null; minPrice?: number | null; trimCount?: number }): number {
  let s = 40;
  if (m.description) s += 20;
  if (m.featuredImage) s += 15;
  if (m.metaTitle) s += 10;
  if (m.minPrice) s += 8;
  if ((m.trimCount || 0) > 2) s += 7;
  return Math.min(98, s);
}

export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
