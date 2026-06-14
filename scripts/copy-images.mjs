/* Copy the Strapi upload files actually referenced by the DB into public/uploads.
   Idempotent (skips files already copied). Pass --dry to only measure.
   Run: node scripts/copy-images.mjs [--dry] */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

for (const line of fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
const SRC = process.env.STRAPI_UPLOADS_DIR;
const DEST = path.join(process.cwd(), "public", "uploads");
const DRY = process.argv.includes("--dry");

const base = (u) => (u ? u.replace(/^\/uploads\//, "").replace(/^\//, "") : null);

async function main() {
  const urls = new Set();
  const add = (u) => { const b = base(u); if (b) urls.add(b); };

  for (const b of await prisma.brand.findMany({ select: { logoUrl: true, coverUrl: true } })) { add(b.logoUrl); add(b.coverUrl); }
  for (const b of await prisma.bodyType.findMany({ select: { imageUrl: true } })) add(b.imageUrl);
  for (const m of await prisma.model.findMany({ select: { featuredImage: true } })) add(m.featuredImage);
  for (const t of await prisma.trim.findMany({ select: { featuredImage: true, galleryImages: true } })) { add(t.featuredImage); (t.galleryImages || []).forEach(add); }
  for (const a of await prisma.article.findMany({ select: { coverImage: true } })) add(a.coverImage);
  for (const a of await prisma.author.findMany({ select: { avatar: true } })) add(a.avatar);
  for (const d of await prisma.dealer.findMany({ select: { logoUrl: true } })) add(d.logoUrl);

  const list = [...urls];
  console.log(`referenced unique files: ${list.length}`);

  let copied = 0, skipped = 0, missing = 0, bytes = 0;
  if (!DRY) fs.mkdirSync(DEST, { recursive: true });
  for (const name of list) {
    const from = path.join(SRC, name);
    const to = path.join(DEST, name);
    if (!fs.existsSync(from)) { missing++; continue; }
    const sz = fs.statSync(from).size; bytes += sz;
    if (DRY) continue;
    if (fs.existsSync(to) && fs.statSync(to).size === sz) { skipped++; continue; }
    fs.copyFileSync(from, to);
    copied++;
    if (copied % 2000 === 0) console.log(`  …copied ${copied}`);
  }
  console.log(`${DRY ? "[DRY] " : ""}present on disk: ${list.length - missing}, missing: ${missing}, total ${(bytes / 1e6).toFixed(0)} MB`);
  if (!DRY) console.log(`copied: ${copied}, already-present: ${skipped}`);
  await prisma.$disconnect();
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
