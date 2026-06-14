"use client";

import { useEffect, useRef, useState } from "react";
import { ArticleCard } from "./ArticleCard";
import type { ArticleCardData } from "@/lib/blog";

/** Infinite-scroll article grid. Server renders page 1 into `initial`; further
 *  pages stream from /api/articles. Parent passes key={type+category}. */
export function InfiniteArticles({
  initial, pages, type, category,
}: { initial: ArticleCardData[]; pages: number; type: string; category?: string }) {
  const [items, setItems] = useState<ArticleCardData[]>(initial);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const done = page >= pages;
  const query = `type=${encodeURIComponent(type)}${category ? `&category=${encodeURIComponent(category)}` : ""}`;

  useEffect(() => { setItems(initial); setPage(1); }, [type, category]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (done) return;
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(async (entries) => {
      if (!entries[0].isIntersecting || busy.current) return;
      busy.current = true; setLoading(true);
      const next = page + 1;
      try {
        const r = await fetch(`/api/articles?${query}&page=${next}`);
        const d = await r.json();
        if (Array.isArray(d.items)) { setItems((prev) => prev.concat(d.items)); setPage(next); }
      } catch { /* keep sentinel for retry */ }
      busy.current = false; setLoading(false);
    }, { rootMargin: "800px" });
    io.observe(el);
    return () => io.disconnect();
  }, [page, done, query]);

  return (
    <>
      <div className="blog-grid">{items.map((a) => <ArticleCard key={a.id} a={a} />)}</div>
      {!done && (
        <div ref={sentinel} className="inf-sentinel" aria-hidden={!loading}>
          <span className="inf-spin" /> Loading more…
        </div>
      )}
    </>
  );
}
