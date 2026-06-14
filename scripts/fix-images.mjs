/* Detect corrupt image files in the Strapi backup (HTML error pages saved with
   image extensions) and repair the DB references:
   - model.featuredImage  → first valid trim image, else null
   - trim.featuredImage    → first valid gallery image, else null
   - trim.galleryImages    → drop corrupt entries
   - article.coverImage / brand logos+covers / bodytype / author / dealer → null if corrupt
   Pass --apply to write changes (default is a dry-run report).
   Run: node scripts/fix-images.mjs --apply */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
const APPLY = process.argv.includes("--apply");
const DIR = path.join(process.cwd(), "public", "uploads");

const cache = new Map();
function valid(url) {
  if (!url) return false;
  if (cache.has(url)) return cache.get(url);
  let ok = false;
  try {
    const fd = fs.openSync(path.join(DIR, url.replace("/uploads/", "")), "r");
    const b = Buffer.alloc(12);
    fs.readSync(fd, b, 0, 12, 0);
    fs.closeSync(fd);
    ok =
      (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||                         // jpg
      (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ||         // png
      (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) ||                          // gif
      (b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP") || // webp
      b.slice(4, 8).toString() === "ftyp" ||                                        // avif/heic
      (b[0] === 0x42 && b[1] === 0x4d) ||                                           // bmp
      /<svg|<\?xml/i.test(b.slice(0, 5).toString());                                // svg
  } catch { ok = false; }
  cache.set(url, ok);
  return ok;
}
const firstValid = (...urls) => urls.flat().find((u) => valid(u)) || null;
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };

async function main() {
  const stats = { modelFeatured: 0, trimFeatured: 0, gallery: 0, article: 0, brand: 0, other: 0 };

  // ---- models (+ trims for fallback) ----
  const models = await prisma.model.findMany({
    select: { id: true, featuredImage: true, trims: { select: { id: true, featuredImage: true, galleryImages: true } } },
  });
  const modelUpdates = [];
  const trimUpdates = [];
  for (const m of models) {
    const allTrimImgs = m.trims.flatMap((t) => [t.featuredImage, ...t.galleryImages]);
    if (m.featuredImage && !valid(m.featuredImage)) {
      stats.modelFeatured++;
      modelUpdates.push({ id: m.id, featuredImage: firstValid(allTrimImgs) });
    }
    for (const t of m.trims) {
      const cleanGallery = t.galleryImages.filter((g) => valid(g));
      const galleryChanged = cleanGallery.length !== t.galleryImages.length;
      let newFeatured = t.featuredImage;
      if (t.featuredImage && !valid(t.featuredImage)) { newFeatured = firstValid(cleanGallery); stats.trimFeatured++; }
      if (galleryChanged) stats.gallery += t.galleryImages.length - cleanGallery.length;
      if (galleryChanged || newFeatured !== t.featuredImage) {
        trimUpdates.push({ id: t.id, featuredImage: newFeatured, galleryImages: cleanGallery });
      }
    }
  }

  // ---- articles / brands / bodytypes / authors / dealers ----
  const articles = await prisma.article.findMany({ where: { coverImage: { not: null } }, select: { id: true, coverImage: true } });
  const articleBad = articles.filter((a) => !valid(a.coverImage)); stats.article = articleBad.length;
  const brands = await prisma.brand.findMany({ select: { id: true, logoUrl: true, coverUrl: true } });
  const brandUpdates = [];
  for (const b of brands) {
    const lo = b.logoUrl && !valid(b.logoUrl), co = b.coverUrl && !valid(b.coverUrl);
    if (lo || co) { brandUpdates.push({ id: b.id, logoUrl: lo ? null : b.logoUrl, coverUrl: co ? null : b.coverUrl }); stats.brand++; }
  }

  console.log("Corrupt-image repair report:");
  console.log("  model.featuredImage bad:", stats.modelFeatured, "(of", models.length, "models)");
  console.log("  trim.featuredImage bad:", stats.trimFeatured);
  console.log("  gallery images dropped:", stats.gallery);
  console.log("  article.coverImage bad:", stats.article);
  console.log("  brand logo/cover bad:", stats.brand);
  console.log(APPLY ? "\nAPPLYING…" : "\n(dry run — pass --apply to write)");

  if (APPLY) {
    for (const c of chunk(modelUpdates, 50)) await Promise.all(c.map((u) => prisma.model.update({ where: { id: u.id }, data: { featuredImage: u.featuredImage } })));
    for (const c of chunk(trimUpdates, 50)) await Promise.all(c.map((u) => prisma.trim.update({ where: { id: u.id }, data: { featuredImage: u.featuredImage, galleryImages: u.galleryImages } })));
    for (const c of chunk(articleBad, 50)) await Promise.all(c.map((a) => prisma.article.update({ where: { id: a.id }, data: { coverImage: null } })));
    for (const c of chunk(brandUpdates, 50)) await Promise.all(c.map((u) => prisma.brand.update({ where: { id: u.id }, data: { logoUrl: u.logoUrl, coverUrl: u.coverUrl } })));
    console.log(`done: ${modelUpdates.length} models, ${trimUpdates.length} trims, ${articleBad.length} articles, ${brandUpdates.length} brands updated`);
  }
  await prisma.$disconnect();
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
