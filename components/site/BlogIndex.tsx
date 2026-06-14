import { InfiniteArticles } from "./InfiniteArticles";
import { listArticles, popularCategories } from "@/lib/blog";

export async function BlogIndex({
  type, page, basePath, heading, sub, category,
}: { type: string; page: number; basePath: string; heading: string; sub: string; category?: string }) {
  const [{ items, total, pages }, cats] = await Promise.all([
    listArticles({ type, page, category }),
    popularCategories(type),
  ]);

  return (
    <>
      <div className="wrap cat-head">
        <div className="eyebrow">{type === "review" ? "Expert reviews" : "Car news"} · UAE</div>
        <h1>{heading}</h1>
        <p>{sub}</p>
      </div>

      <div className="wrap blog-layout">
        <div>
          <div className="cat-toolbar"><div className="ct-count"><b>{total.toLocaleString()}</b> {type === "review" ? "reviews" : "articles"}</div></div>
          <InfiniteArticles key={`${type}:${category || ""}`} initial={items} pages={pages} type={type} category={category} />
        </div>

        <aside className="blog-side">
          <div className="card card-pad">
            <h5 className="side-h">Popular topics</h5>
            <div className="search-tags">
              {cats.map((c) => <a key={c.slug} className="chip" href={`${basePath}?category=${c.slug}`}>{c.name}</a>)}
            </div>
          </div>
          <div className="card card-pad">
            <h5 className="side-h">Explore</h5>
            <div style={{ display: "grid", gap: 8 }}>
              <a className="side-link" href="/search-cars">Browse all new cars →</a>
              <a className="side-link" href="/compare">Compare cars →</a>
              <a className="side-link" href={type === "review" ? "/news" : "/reviews"}>{type === "review" ? "Latest news →" : "Expert reviews →"}</a>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
