// Pure, dependency-free formatting helpers — safe to import from client
// components (no Prisma / next-cache). Re-exported by lib/cars and lib/blog.

const IMG_BASE = (process.env.NEXT_PUBLIC_IMAGE_BASE || "").replace(/\/$/, "");

export function img(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  const path = url.startsWith("/") ? url : `/uploads/${url}`;
  return IMG_BASE ? IMG_BASE + path : path;
}

export function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#39;|&rsquo;|&apos;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, " ").trim();
}

export function formatAED(n?: number | null): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n));
}

export function modelHref(brandSlug: string, modelSlug: string, year?: number | null): string {
  return `/brands/${brandSlug}/${year ?? "latest"}/${modelSlug}`;
}

export function articleHref(a: { type: string; slug: string }): string {
  return `/${a.type === "review" ? "reviews" : "news"}/${a.slug}`;
}
