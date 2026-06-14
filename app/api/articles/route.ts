import { NextRequest, NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { listArticles } from "@/lib/blog";

export const revalidate = 600;

const cachedArticles = unstable_cache(
  (a: { type?: string; category?: string; page?: number }) => listArticles(a),
  ["api-articles-v1"], { revalidate: 600 },
);

// GET /api/articles?type=news|review&page=n&category=slug — for infinite scroll.
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const { total, page, pages, items } = await cachedArticles({
    type: sp.get("type") || undefined,
    category: sp.get("category") || undefined,
    page: sp.get("page") ? Number(sp.get("page")) : 1,
  });
  return NextResponse.json(
    { items, page, pages, total },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400" } },
  );
}
