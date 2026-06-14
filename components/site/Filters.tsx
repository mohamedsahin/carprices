"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

interface Facets {
  brands: { name: string; slug: string; _count: { models: number } }[];
  bodyTypes: { name: string; slug: string }[];
  fuels: string[];
  priceMin: number;
  priceMax: number;
}

const SEGMENTS = [
  { key: "electric", label: "Electric" },
  { key: "luxury", label: "Luxury" },
  { key: "offroad", label: "Off-road" },
  { key: "fuelEfficient", label: "Fuel efficient" },
  { key: "spacious", label: "7+ seats" },
];

// decorative price histogram bars
const BARS = [4, 7, 11, 16, 22, 30, 38, 30, 24, 28, 23, 18, 13, 9, 6, 4];

export function Filters({ facets }: { facets: Facets }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [openBrand, setOpenBrand] = useState(false);
  const [openYear, setOpenYear] = useState(false);

  const push = useCallback(
    (next: URLSearchParams) => { next.delete("page"); router.push(`/search-cars?${next.toString()}`); },
    [router],
  );
  const setParam = useCallback(
    (k: string, v: string | null) => { const n = new URLSearchParams(sp.toString()); if (v) n.set(k, v); else n.delete(k); push(n); },
    [sp, push],
  );
  const list = (k: string) => (sp.get(k) || "").split(",").filter(Boolean);
  const inList = (k: string, v: string) => list(k).includes(v);
  const toggleList = (k: string, v: string) => {
    const cur = list(k);
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    setParam(k, next.join(",") || null);
  };
  const cur = (k: string) => sp.get(k) || "";

  const years = [2025, 2024, 2023, 2022, 2021, 2020];

  return (
    <aside className="flt">
      <div className="flt-head">
        <span className="flt-title">Filter by</span>
        <button className="flt-reset" onClick={() => router.push("/search-cars")}>Reset all ✕</button>
      </div>

      {/* PRICE */}
      <div className="flt-sec">
        <div className="flt-k">Price range (AED)</div>
        <div className="flt-hist">{BARS.map((h, i) => <span key={i} style={{ height: `${h}px` }} className={i > 1 && i < 11 ? "on" : ""} />)}</div>
        <div className="flt-range">
          <label>From<select value={cur("minPrice")} onChange={(e) => setParam("minPrice", e.target.value || null)}>
            <option value="">Any</option>{[50000, 100000, 150000, 200000, 300000].map((p) => <option key={p} value={p}>{p.toLocaleString()}</option>)}
          </select></label>
          <label>To<select value={cur("maxPrice")} onChange={(e) => setParam("maxPrice", e.target.value || null)}>
            <option value="">Any</option>{[100000, 150000, 200000, 300000, 500000, 1000000].map((p) => <option key={p} value={p}>{p.toLocaleString()}</option>)}
          </select></label>
        </div>
      </div>

      {/* BRAND (collapsible) */}
      <div className="flt-sec">
        <button className="flt-collapse" onClick={() => setOpenBrand((o) => !o)}>Car brand<span>{openBrand ? "▴" : "▾"}</span></button>
        {openBrand && (
          <div className="flt-scroll">
            {facets.brands.map((b) => (
              <label key={b.slug} className="flt-check">
                <input type="checkbox" checked={inList("brand", b.slug)} onChange={() => toggleList("brand", b.slug)} />
                <span>{b.name}</span><em>{b._count.models}</em>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* MODEL & YEAR (collapsible) */}
      <div className="flt-sec">
        <button className="flt-collapse" onClick={() => setOpenYear((o) => !o)}>Model year<span>{openYear ? "▴" : "▾"}</span></button>
        {openYear && (
          <div className="flt-tags">
            {years.map((y) => (
              <button key={y} className={`flt-pill${cur("year") === String(y) ? " on" : ""}`} onClick={() => setParam("year", cur("year") === String(y) ? null : String(y))}>{y}</button>
            ))}
          </div>
        )}
      </div>

      {/* BODY TYPE (checkboxes) */}
      <div className="flt-sec">
        <div className="flt-k">Body type</div>
        <div className="flt-grid2">
          {facets.bodyTypes.map((b) => (
            <label key={b.slug} className="flt-check">
              <input type="checkbox" checked={inList("body", b.slug)} onChange={() => toggleList("body", b.slug)} />
              <span>{b.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* TRANSMISSION (segmented) */}
      <div className="flt-sec">
        <div className="flt-k">Transmission</div>
        <div className="flt-seg">
          {["", "Automatic", "Manual"].map((t) => (
            <button key={t || "any"} className={cur("transmission") === t ? "on" : ""} onClick={() => setParam("transmission", t || null)}>{t || "Any"}</button>
          ))}
        </div>
      </div>

      {/* FUEL (checkboxes) */}
      <div className="flt-sec">
        <div className="flt-k">Fuel type</div>
        <div className="flt-grid2">
          {facets.fuels.map((f) => (
            <label key={f} className="flt-check">
              <input type="checkbox" checked={inList("fuel", f)} onChange={() => toggleList("fuel", f)} />
              <span>{f}</span>
            </label>
          ))}
        </div>
      </div>

      {/* CATEGORY */}
      <div className="flt-sec">
        <div className="flt-k">Category</div>
        <div className="flt-tags">
          {SEGMENTS.map((s) => (
            <button key={s.key} className={`flt-pill${cur("segment") === s.key ? " on" : ""}`} onClick={() => setParam("segment", cur("segment") === s.key ? null : s.key)}>{s.label}</button>
          ))}
        </div>
      </div>
    </aside>
  );
}
