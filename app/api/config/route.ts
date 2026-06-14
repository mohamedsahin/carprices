import { NextResponse } from "next/server";
import { getSiteConfig } from "@/lib/admin";

export const revalidate = 60;

// Public branding + active promo banner (consumed by <SiteBranding/>).
export async function GET() {
  const c = await getSiteConfig();
  return NextResponse.json({
    accent: c.accent, accent600: c.accent600, accent700: c.accent700, accentGlow: c.accentGlow, edges: c.edges,
    campActive: c.campActive, campLabel: c.campLabel, campCta: c.campCta, campEmoji: c.campEmoji, campHref: c.campHref,
  }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" } });
}
