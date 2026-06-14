/* ============================================================
   Strapi → CarPrices.ae (Prisma/Neon) data import.
   Reads the restored Strapi dump (cpsrc) and writes the new schema.
   Idempotent: clears target tables first, preserves Strapi ids.
   Run:  node scripts/import-strapi.mjs
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { PrismaClient } from "@prisma/client";

// --- load .env.local (Prisma CLI/runtime doesn't read it automatically) ---
for (const line of fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const src = new pg.Pool({ connectionString: process.env.STRAPI_SRC_URL, max: 4 });
const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

const q = async (text, params) => (await src.query(text, params)).rows;
const camel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
const int = (v) => { const n = num(v); return n === null ? null : Math.round(n); };
const bool = (v) => v === true;
const chunk = (arr, n) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; };

// unique-slug guard within a namespace
const uniq = (set, base, id) => {
  let s = (base || `item-${id}`).toString();
  if (!set.has(s)) { set.add(s); return s; }
  s = `${s}-${id}`; set.add(s); return s;
};

async function buildImageMap() {
  console.log("• loading file→entity image map …");
  const rows = await q(
    `SELECT m.related_type, m.field, m.related_id, f.url, m."order"
       FROM files_related_morphs m JOIN files f ON f.id = m.file_id
      WHERE f.url IS NOT NULL
      ORDER BY m.related_id, m."order" NULLS LAST, m.id`
  );
  const map = new Map(); // key `${type}|${field}|${id}` → [urls]
  for (const r of rows) {
    const k = `${r.related_type}|${r.field}|${r.related_id}`;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r.url);
  }
  return {
    one: (type, field, id) => (map.get(`${type}|${field}|${id}`) || [])[0] || null,
    all: (type, field, id) => map.get(`${type}|${field}|${id}`) || [],
  };
}

async function linkMap(table, fromCol, toCol) {
  const rows = await q(`SELECT ${fromCol} a, ${toCol} b FROM ${table} WHERE ${fromCol} IS NOT NULL AND ${toCol} IS NOT NULL`);
  const m = new Map(); // a → [b...]
  for (const r of rows) { if (!m.has(r.a)) m.set(r.a, []); m.get(r.a).push(r.b); }
  return m;
}

async function main() {
  const t0 = Date.now();
  const img = await buildImageMap();

  // wipe target (respect FK order)
  console.log("• clearing target tables …");
  await prisma.$transaction([
    prisma.trim.deleteMany(), prisma.model.deleteMany(),
    prisma.article.deleteMany(), prisma.author.deleteMany(),
    prisma.category.deleteMany(), prisma.tag.deleteMany(),
    prisma.bodyType.deleteMany(), prisma.brand.deleteMany(), prisma.dealer.deleteMany(),
  ]);

  // ---------- BRANDS ----------
  const popularBrandIds = new Set((await q(`SELECT car_brand_id b FROM homes_car_brands_links`)).map(r => r.b));
  const brandSlugs = new Set();
  const brands = await q(`SELECT id,name,slug,description FROM car_brands WHERE locale='en' OR locale IS NULL ORDER BY id`);
  await prisma.brand.createMany({
    data: brands.filter(b => b.name).map(b => ({
      id: b.id, name: b.name, slug: uniq(brandSlugs, b.slug || b.name, b.id),
      description: b.description || null,
      logoUrl: img.one("api::car-brand.car-brand", "brandLogo", b.id),
      coverUrl: img.one("api::car-brand.car-brand", "coverImage", b.id),
      isPopular: popularBrandIds.has(b.id),
    })), skipDuplicates: true,
  });
  const brandIds = new Set(brands.map(b => b.id));
  console.log(`  brands: ${brandIds.size}`);

  // ---------- BODY TYPES ----------
  const btSlugs = new Set();
  const bts = await q(`SELECT id,name,slug FROM car_body_types ORDER BY id`);
  await prisma.bodyType.createMany({
    data: bts.filter(b => b.name).map(b => ({
      id: b.id, name: b.name, slug: uniq(btSlugs, b.slug || b.name, b.id),
      imageUrl: img.one("api::car-body-type.car-body-type", "image", b.id),
    })), skipDuplicates: true,
  });
  const bodyTypeIds = new Set(bts.map(b => b.id));
  console.log(`  body types: ${bodyTypeIds.size}`);

  // ---------- AUTHORS ----------
  const authors = await q(`SELECT * FROM authors WHERE locale='en' OR locale IS NULL ORDER BY id`);
  await prisma.author.createMany({
    data: authors.filter(a => a.name).map(a => ({
      id: a.id, name: a.name, email: a.email || null, bio: a.author_description || null,
      position: a.position || null, location: a.location || null,
      instagram: a.instagram || null, twitter: a.twitter || null, linkedin: a.linkedin || null,
      avatar: img.one("api::author.author", "avatar", a.id),
    })), skipDuplicates: true,
  });
  const authorIds = new Set(authors.map(a => a.id));
  console.log(`  authors: ${authorIds.size}`);

  // ---------- CATEGORIES / TAGS ----------
  const catSlugs = new Set();
  const cats = await q(`SELECT id,name,slug,popular FROM article_categories WHERE locale='en' OR locale IS NULL ORDER BY id`);
  await prisma.category.createMany({
    data: cats.filter(c => c.name).map(c => ({ id: c.id, name: c.name, slug: uniq(catSlugs, c.slug || c.name, c.id), popular: bool(c.popular) })),
    skipDuplicates: true,
  });
  const catIds = new Set(cats.map(c => c.id));
  const tagSlugs = new Set();
  const tags = await q(`SELECT id,title,slug,popular FROM article_tags WHERE locale='en' OR locale IS NULL ORDER BY id`);
  await prisma.tag.createMany({
    data: tags.filter(t => t.title).map(t => ({ id: t.id, title: t.title, slug: uniq(tagSlugs, t.slug || t.title, t.id), popular: bool(t.popular) })),
    skipDuplicates: true,
  });
  const tagIds = new Set(tags.map(t => t.id));
  console.log(`  categories: ${catIds.size}, tags: ${tagIds.size}`);

  // ---------- MODELS ----------
  const modelBrand = await linkMap("car_models_car_brands_links", "car_model_id", "car_brand_id");
  const models = await q(`SELECT id,name,slug,meta_title,description,is_featured,is_electric_featured FROM car_models WHERE locale='en' OR locale IS NULL ORDER BY id`);
  const modelSlugSets = new Map(); // brandId → Set
  const importedModelIds = new Set();
  const modelData = [];
  for (const m of models) {
    if (!m.name) continue;
    const bId = (modelBrand.get(m.id) || []).find(b => brandIds.has(b));
    if (!bId) continue; // skip models without a valid brand
    if (!modelSlugSets.has(bId)) modelSlugSets.set(bId, new Set());
    modelData.push({
      id: m.id, name: m.name, slug: uniq(modelSlugSets.get(bId), m.slug || m.name, m.id),
      metaTitle: m.meta_title || null, description: m.description || null,
      isFeatured: bool(m.is_featured), isElectricFeatured: bool(m.is_electric_featured),
      featuredImage: img.one("api::car-model.car-model", "featuredImage", m.id),
      brandId: bId,
    });
    importedModelIds.add(m.id);
  }
  for (const c of chunk(modelData, 500)) await prisma.model.createMany({ data: c, skipDuplicates: true });
  console.log(`  models: ${modelData.length}`);

  // ---------- TRIMS ----------
  const trimModel = await linkMap("car_trims_car_models_links", "car_trim_id", "car_model_id");
  const trimBrand = await linkMap("car_trims_car_brands_links", "car_trim_id", "car_brand_id");
  const trimBody = await linkMap("car_trims_car_body_types_links", "car_trim_id", "car_body_type_id");

  const BOOL_COLS = ["have_abs","have_front_airbags","have_side_airbags","have_rear_airbags","have_front_park_assist","have_rear_park_assist","have_rear_parking_camera","have_360_parking_camera","have_cruise_control","have_adaptive_cruise_control","have_lane_change_assist","have_leather_interior","have_fabric_interior","have_apple_car_play","have_android_auto","have_rear_seat_entertainment","have_cooled_seats","have_climate_control","have_music","have_technology","have_performance","is_luxury","is_premium_luxury","is_affordable_luxury","is_safety","is_fuel_efficient","is_off_road","is_dune_bashing","is_spacious","is_electric","is_manual_transmission","is_discontinued","high_trim"];
  const STR_COLS = ["name","slug","main_slug","description","engine","torque","transmission","gear_box","drive","fuel_type","motor","motor_type","battery_capacity","charging_time","battery_warranty","cylinders","front_brakes","rear_brakes","fuel_tank_size","wheels","tyres_front","tyres_rear","cargo_space","seating_capacity"];
  const FLOAT_COLS = ["price","displacement","power","range","zero_to_hundred","top_speed","fuel_consumption","length","width","height","wheelbase","weight"];
  const INT_COLS = ["year","airbags","doors"];

  const trims = await q(`SELECT * FROM car_trims WHERE locale='en' OR locale IS NULL ORDER BY id`);
  const trimData = [];
  const modelAgg = new Map(); // modelId → {prices:[], years:Set, bodies:Map}
  const trimSlugSets = new Map(); // modelId → Set
  for (const t of trims) {
    const mId = (trimModel.get(t.id) || []).find(m => importedModelIds.has(m));
    if (!mId) continue;
    const bodyId = (trimBody.get(t.id) || []).find(b => bodyTypeIds.has(b)) || null;
    const brId = (trimBrand.get(t.id) || []).find(b => brandIds.has(b)) || null;
    if (!trimSlugSets.has(mId)) trimSlugSets.set(mId, new Set());
    const row = {
      id: t.id, modelId: mId, brandId: brId, bodyTypeId: bodyId,
      name: t.name || "Base", slug: uniq(trimSlugSets.get(mId), t.slug || t.name || `trim-${t.id}`, t.id),
      mainSlug: t.main_slug || null,
      featuredImage: img.one("api::car-trim.car-trim", "featuredImage", t.id),
      galleryImages: img.all("api::car-trim.car-trim", "gallery_images", t.id),
    };
    for (const c of STR_COLS) if (c !== "name" && c !== "slug" && c !== "main_slug") row[camel(c)] = t[c] || null;
    row.description = t.description || null;
    for (const c of FLOAT_COLS) row[camel(c)] = num(t[c]);
    for (const c of INT_COLS) row[camel(c)] = int(t[c]);
    for (const c of BOOL_COLS) row[camel(c)] = bool(t[c]);
    trimData.push(row);

    if (!modelAgg.has(mId)) modelAgg.set(mId, { prices: [], years: new Set(), bodies: new Map() });
    const ag = modelAgg.get(mId);
    if (row.price != null) ag.prices.push(row.price);
    if (row.year != null) ag.years.add(row.year);
    if (bodyId) ag.bodies.set(bodyId, (ag.bodies.get(bodyId) || 0) + 1);
  }
  for (const c of chunk(trimData, 1000)) await prisma.trim.createMany({ data: c, skipDuplicates: true });
  console.log(`  trims: ${trimData.length}`);

  // model aggregates (price range, years, dominant body type)
  console.log("• updating model aggregates …");
  for (const c of chunk([...modelAgg.entries()], 50)) {
    await Promise.all(c.map(([mId, ag]) => {
      const dominantBody = [...ag.bodies.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
      return prisma.model.update({
        where: { id: mId },
        data: {
          minPrice: ag.prices.length ? Math.min(...ag.prices) : null,
          maxPrice: ag.prices.length ? Math.max(...ag.prices) : null,
          years: [...ag.years].sort((a, b) => b - a),
          bodyTypeId: dominantBody,
        },
      });
    }));
  }

  // ---------- ARTICLES ----------
  const artType = await linkMap("articles_article_type_links", "article_id", "article_type_id");
  const typeIsReview = new Set((await q(`SELECT id FROM article_types WHERE lower(slug) LIKE 'reviews%'`)).map(r => r.id));
  const artAuthor = await linkMap("articles_author_links", "article_id", "author_id");
  const artCat = await linkMap("article_categories_articles_links", "article_id", "article_category_id");
  const artTag = await linkMap("article_tags_articles_links", "article_id", "article_tag_id");
  const artBrand = await linkMap("car_brands_articles_links", "article_id", "car_brand_id");
  const artModel = await linkMap("car_models_articles_links", "article_id", "car_model_id");

  const articleSlugs = new Set();
  const articles = await q(`SELECT id,title,meta_title,slug,summary,content,view_count,featured,helpful_yes,helpful_no,published_at,created_at FROM articles WHERE locale='en' OR locale IS NULL ORDER BY id`);
  const artData = [];
  const artRel = []; // {id, cats, tags, brands, models}
  for (const a of articles) {
    if (!a.title) continue;
    const isReview = (artType.get(a.id) || []).some(tid => typeIsReview.has(tid));
    const words = (a.content || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    const aId = (artAuthor.get(a.id) || []).find(x => authorIds.has(x)) || null;
    artData.push({
      id: a.id, title: a.title, metaTitle: a.meta_title || null,
      slug: uniq(articleSlugs, a.slug || `article-${a.id}`, a.id),
      summary: a.summary || null, content: a.content || null,
      coverImage: img.one("api::article.article", "coverImage", a.id),
      type: isReview ? "review" : "news",
      featured: bool(a.featured), viewCount: int(a.view_count) || 0,
      helpfulYes: int(a.helpful_yes) || 0, helpfulNo: int(a.helpful_no) || 0,
      readMinutes: Math.max(1, Math.ceil(words / 200)),
      authorId: aId, publishedAt: a.published_at || null, createdAt: a.created_at || undefined,
    });
    artRel.push({
      id: a.id,
      cats: (artCat.get(a.id) || []).filter(x => catIds.has(x)),
      tags: (artTag.get(a.id) || []).filter(x => tagIds.has(x)),
      brands: (artBrand.get(a.id) || []).filter(x => brandIds.has(x)),
      models: (artModel.get(a.id) || []).filter(x => importedModelIds.has(x)),
    });
  }
  for (const c of chunk(artData, 500)) await prisma.article.createMany({ data: c, skipDuplicates: true });
  console.log(`  articles: ${artData.length}`);

  // article relations (m2m connect), batched
  console.log("• connecting article relations …");
  for (const c of chunk(artRel.filter(r => r.cats.length || r.tags.length || r.brands.length || r.models.length), 25)) {
    await Promise.all(c.map(r => prisma.article.update({
      where: { id: r.id },
      data: {
        categories: { connect: r.cats.map(id => ({ id })) },
        tags: { connect: r.tags.map(id => ({ id })) },
        brands: { connect: r.brands.map(id => ({ id })) },
        models: { connect: r.models.map(id => ({ id })) },
      },
    })));
  }

  // ---------- DEALERS ----------
  const dealers = await q(`SELECT * FROM car_dealers ORDER BY id`);
  const d0 = dealers[0] || {};
  const pick = (row, ...names) => { for (const n of names) if (row[n]) return row[n]; return null; };
  await prisma.dealer.createMany({
    data: dealers.filter(d => pick(d, "name", "title")).map(d => ({
      id: d.id, name: pick(d, "name", "title"), slug: pick(d, "slug"),
      emirate: pick(d, "emirate", "city", "location"), address: pick(d, "address", "location"),
      phone: pick(d, "phone", "phone_number", "contact_number"), website: pick(d, "website", "url"),
      logoUrl: img.one("api::car-dealer.car-dealer", "logo", d.id),
    })), skipDuplicates: true,
  });
  console.log(`  dealers: ${dealers.length} (cols: ${Object.keys(d0).join(",")})`);

  const counts = {
    brands: await prisma.brand.count(), bodyTypes: await prisma.bodyType.count(),
    models: await prisma.model.count(), trims: await prisma.trim.count(),
    articles: await prisma.article.count(), authors: await prisma.author.count(),
    categories: await prisma.category.count(), tags: await prisma.tag.count(),
    dealers: await prisma.dealer.count(),
  };
  console.log("\n✅ import complete in", ((Date.now() - t0) / 1000).toFixed(1), "s");
  console.log(counts);

  await src.end();
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error("IMPORT FAILED:", e); await src.end().catch(() => {}); await prisma.$disconnect(); process.exit(1); });
