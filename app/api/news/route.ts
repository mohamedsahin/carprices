import { NextResponse } from "next/server";
import { listArticles, articleHref } from "@/lib/blog";
import { img } from "@/lib/cars";

export const revalidate = 1800;

/** Latest news for the homepage news strip (consumed by index.html). */
export async function GET() {
  const { items } = await listArticles({ type: "news", page: 1 });
  const data = items.slice(0, 6).map((a) => ({
    title: a.title,
    href: articleHref(a),
    cover: img(a.coverImage),
    category: a.categories[0]?.name || "News",
    author: a.author?.name || "CarPrices Team",
    readMinutes: a.readMinutes || 3,
    date: a.publishedAt
      ? new Date(a.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      : "",
  }));
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" },
  });
}
