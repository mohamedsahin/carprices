"use client";

import { useEffect, useRef, useState } from "react";
import { CarCard } from "./CarCard";
import type { CarCardModel } from "@/lib/cars";

/** Server renders page 1 (SEO-friendly) into `initial`; this appends further
 *  pages from /api/cars as the sentinel scrolls into view. Parent should pass
 *  key={query} so a filter change remounts with fresh data. */
export function InfiniteCars({
  initial, pages, query, gridClass = "srch-grid",
}: { initial: CarCardModel[]; pages: number; query: string; gridClass?: string }) {
  const [items, setItems] = useState<CarCardModel[]>(initial);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const done = page >= pages;

  useEffect(() => { setItems(initial); setPage(1); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (done) return;
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(async (entries) => {
      if (!entries[0].isIntersecting || busy.current) return;
      busy.current = true; setLoading(true);
      const next = page + 1;
      try {
        const r = await fetch(`/api/cars?${query}${query ? "&" : ""}page=${next}`);
        const d = await r.json();
        if (Array.isArray(d.models)) { setItems((prev) => prev.concat(d.models)); setPage(next); }
      } catch { /* keep the sentinel; user can scroll to retry */ }
      busy.current = false; setLoading(false);
    }, { rootMargin: "800px" });
    io.observe(el);
    return () => io.disconnect();
  }, [page, done, query]);

  return (
    <>
      <div className={gridClass}>{items.map((m) => <CarCard key={m.id} m={m} />)}</div>
      {!done && (
        <div ref={sentinel} className="inf-sentinel" aria-hidden={!loading}>
          <span className="inf-spin" /> Loading more cars…
        </div>
      )}
    </>
  );
}
