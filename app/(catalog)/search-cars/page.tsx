import type { Metadata } from "next";
import { Filters } from "@/components/site/Filters";
import { InfiniteCars } from "@/components/site/InfiniteCars";
import { listModels, getFacets, type CarFilters } from "@/lib/cars";

export const revalidate = 3600;

type SP = Record<string, string | string[] | undefined>;
const s = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const n = (v: string | string[] | undefined) => { const x = s(v); return x ? Number(x) : undefined; };

function parse(sp: SP): CarFilters {
  return {
    brand: s(sp.brand), body: s(sp.body), fuel: s(sp.fuel), transmission: s(sp.transmission),
    segment: s(sp.segment), q: s(sp.q), sort: s(sp.sort),
    minPrice: n(sp.minPrice), maxPrice: n(sp.maxPrice), year: n(sp.year), seats: n(sp.seats), page: n(sp.page),
  };
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const f = parse(await searchParams);
  const bits = [f.brand && f.brand.split(",")[0], f.body, f.fuel].filter(Boolean);
  return {
    title: bits.length
      ? `${bits.join(" ").replace(/\b\w/g, (c) => c.toUpperCase())} Cars in the UAE — Prices & Specs | CarPrices.ae`
      : "Find Your Perfect New Car by Price, Type & More | CarPrices.ae",
    description: "Browse new cars in the UAE. Filter by brand, body type, price, fuel and transmission — real prices, specs and the true cost to own.",
    alternates: { canonical: "/search-cars" },
  };
}

const SORTS = [
  { key: "", label: "Newest" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
];

export default async function SearchCarsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = parse(sp);
  const [facets, result] = await Promise.all([getFacets(), listModels(f)]);
  const { models, total, pages } = result;

  // filter querystring (minus page) — drives /api/cars + remounts on change
  const carsParams = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) { const val = s(v); if (val && k !== "page") carsParams.set(k, val); }
  const carsQuery = carsParams.toString();

  const qs = (patch: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) { const val = s(v); if (val) p.set(k, val); }
    for (const [k, v] of Object.entries(patch)) { if (v === undefined || v === "") p.delete(k); else p.set(k, String(v)); }
    return `/search-cars?${p.toString()}`;
  };

  return (
    <div className="srch">
      <Filters facets={facets} />

      <div className="srch-main">
        <div className="srch-bar">
          <h1 className="srch-count">{total.toLocaleString()} cars available</h1>
          <div className="srch-sort">
            <span>Sort</span>
            {SORTS.map((srt) => (
              <a key={srt.key} className={`srch-sortlink${(f.sort || "") === srt.key ? " on" : ""}`} href={qs({ sort: srt.key || undefined, page: undefined })}>{srt.label}</a>
            ))}
          </div>
        </div>

        {models.length === 0 ? (
          <div className="srch-empty">No cars match these filters. <a href="/search-cars">Reset</a></div>
        ) : (
          <InfiniteCars key={carsQuery} initial={models} pages={pages} query={carsQuery} gridClass="srch-grid" />
        )}
      </div>
    </div>
  );
}
