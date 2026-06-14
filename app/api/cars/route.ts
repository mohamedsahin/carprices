import { NextRequest, NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { listModels, type CarFilters } from "@/lib/cars";

export const revalidate = 600;

// Server-side data cache (works even without a CDN): identical filter+page combos
// skip the DB for 10 min. Cache-Control below additionally lets a CDN/browser cache.
const cachedList = unstable_cache((f: CarFilters) => listModels(f), ["api-cars-v1"], { revalidate: 600 });

const num = (v: string | null) => (v ? Number(v) : undefined);

function parse(sp: URLSearchParams): CarFilters {
  return {
    brand: sp.get("brand") || undefined,
    body: sp.get("body") || undefined,
    fuel: sp.get("fuel") || undefined,
    transmission: sp.get("transmission") || undefined,
    segment: sp.get("segment") || undefined,
    q: sp.get("q") || undefined,
    sort: sp.get("sort") || undefined,
    minPrice: num(sp.get("minPrice")),
    maxPrice: num(sp.get("maxPrice")),
    year: num(sp.get("year")),
    seats: num(sp.get("seats")),
    page: num(sp.get("page")),
  };
}

// GET /api/cars?…filters…&page=n — paginated car list for infinite scroll.
export async function GET(req: NextRequest) {
  const { total, page, pages, models } = await cachedList(parse(req.nextUrl.searchParams));
  return NextResponse.json(
    { models, page, pages, total },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400" } },
  );
}
