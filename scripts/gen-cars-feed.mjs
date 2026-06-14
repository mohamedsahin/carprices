/* Generate public/js/cars.js (window.CARS) from the live database, in the exact
   shape the prototype AI expects — so the chatbot, AI Finder, concierge, SEO and
   dashboard all run on REAL cars and deep-link to the real detail pages.
   Run: node scripts/gen-cars-feed.mjs */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

const CAP = 90;            // total cars in the feed (keeps AI prompt lean)
const PER_BRAND = 3;       // diversity cap

const seats = (s) => { const m = (s || "").match(/\d+/); return m ? Number(m[0]) : 5; };
const median = (a) => { const x = a.filter((n) => n > 0).sort((p, q) => p - q); return x.length ? x[Math.floor(x.length / 2)] : 0; };

async function main() {
  const models = await prisma.model.findMany({
    where: { minPrice: { gt: 0 } },
    select: {
      name: true, slug: true, featuredImage: true, minPrice: true, maxPrice: true, years: true, isElectricFeatured: true, isFeatured: true,
      brand: { select: { name: true, slug: true } },
      bodyType: { select: { name: true } },
      trims: { select: { fuelType: true, power: true, seatingCapacity: true, fuelConsumption: true, isElectric: true, isFuelEfficient: true, featuredImage: true } },
    },
  });

  // enrich every candidate, then curate for diversity (price bands + powertrains)
  const enriched = models.filter((m) => m.years.length).map((m) => {
    const t = m.trims;
    const hasEV = t.some((x) => x.isElectric || /electric/i.test(x.fuelType || ""));
    const hasHybrid = t.some((x) => /hybrid/i.test(x.fuelType || ""));
    const pt = hasHybrid ? "hybrid" : hasEV ? "ev" : "ice";
    const power = Math.round(Math.max(0, ...t.map((x) => x.power || 0))) || 0;
    const fuel = pt === "ev" ? 0 : median(t.map((x) => x.fuelConsumption || 0));
    const img = m.featuredImage || t.find((x) => x.featuredImage)?.featuredImage || null;
    const priceRating = m.minPrice > 300000 ? "fair" : t.some((x) => x.isFuelEfficient) ? "great" : "good";
    return {
      id: `${m.brand.slug}-${m.slug}`, brand: m.brand.name, model: m.name, year: m.years[0],
      body: m.bodyType?.name || "Car", pt,
      priceFrom: Math.round(m.minPrice), priceTo: Math.round(m.maxPrice || m.minPrice),
      rating: 4.5, reviews: 0, offers: Math.min(9, t.length || 1), priceRating,
      seats: seats(t.find((x) => x.seatingCapacity)?.seatingCapacity), power,
      fuel: Math.round(fuel * 10) / 10,
      href: `/brands/${m.brand.slug}/${m.years[0]}/${m.slug}`, img,
      _brand: m.brand.slug, _featured: m.isFeatured, _hasImg: !!img, _trims: t.length,
    };
  });

  const rank = (a, b) => (b._hasImg - a._hasImg) || (b._featured - a._featured) || (b._trims - a._trims);
  const evPool = enriched.filter((c) => c.pt === "ev").sort(rank);
  const hyPool = enriched.filter((c) => c.pt === "hybrid").sort(rank);
  const icePool = enriched.filter((c) => c.pt === "ice").sort(rank);

  const perBrand = {};
  const picked = [];
  const take = (pool, max) => {
    let n = 0;
    for (const c of pool) {
      if (picked.length >= CAP || n >= max) break;
      if ((perBrand[c._brand] || 0) >= PER_BRAND) continue;
      perBrand[c._brand] = (perBrand[c._brand] || 0) + 1;
      picked.push(c); n++;
    }
  };
  take(evPool, 18);            // guarantee EVs
  take(hyPool, 16);            // guarantee hybrids
  take(icePool, CAP);          // fill the rest with a brand-diverse ICE spread
  // if still short (brand caps), top up ignoring caps
  for (const c of [...icePool, ...hyPool, ...evPool]) { if (picked.length >= CAP) break; if (!picked.includes(c)) picked.push(c); }

  const DATA = picked.map(({ _brand, _featured, _hasImg, _trims, ...c }) => c);

  const body =
`/* ============================================================
   CarPrices.ae — new-car dataset (AUTO-GENERATED from the live DB)
   Do not edit by hand. Regenerate: node scripts/gen-cars-feed.mjs
   Requires costmodel.js (computeCost) loaded first.
   ============================================================ */
(function () {
  'use strict';
  var DATA = ${JSON.stringify(DATA, null, 0)};
  DATA.forEach(function (c, i) {
    c.idx = i;
    c.tc = window.computeCost ? window.computeCost({
      sticker: c.priceFrom, powertrain: c.pt, dailyKm: 55, salikGates: 4,
      insRate: 4, downPct: 20, apr: 3.5, termYears: 4, ownYears: 5
    }).monthlyOutlay : 0;
  });
  window.CARS = DATA;
  window.PTLABEL = { ice: 'Petrol', hybrid: 'Hybrid', ev: 'Electric' };
  window.PRLABEL = { great: 'Great price', good: 'Good price', fair: 'Fair price' };
})();
`;
  fs.writeFileSync(path.join(process.cwd(), "public", "js", "cars.js"), body);
  const evs = DATA.filter((c) => c.pt === "ev").length, hy = DATA.filter((c) => c.pt === "hybrid").length;
  console.log(`wrote public/js/cars.js — ${DATA.length} real cars (${evs} EV, ${hy} hybrid), ${Object.keys(perBrand).length} brands`);
  await prisma.$disconnect();
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
