import { CarImage } from "./CarImage";
import { ArticleCard } from "./ArticleCard";
import { articleHref, type ArticleCardData } from "@/lib/blog";
import { modelHref, img } from "@/lib/cars";
import type { getArticle } from "@/lib/blog";

type Article = NonNullable<Awaited<ReturnType<typeof getArticle>>>;

function fmtDate(d?: Date | null) {
  return d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
}

export function ArticleView({ a, related }: { a: Article; related: ArticleCardData[] }) {
  const cat = a.categories[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": a.type === "review" ? "Review" : "NewsArticle",
    headline: a.title,
    image: img(a.coverImage) || undefined,
    datePublished: a.publishedAt?.toISOString(),
    dateModified: a.updatedAt?.toISOString(),
    author: a.author ? { "@type": "Person", name: a.author.name } : { "@type": "Organization", name: "CarPrices.ae" },
    publisher: { "@type": "Organization", name: "CarPrices.ae" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="wrap article-wrap">
        <div className="vdp-crumb">
          <a href={a.type === "review" ? "/reviews" : "/news"}>{a.type === "review" ? "Reviews" : "News"}</a>
          {cat ? <> / {cat.name}</> : null}
        </div>
        <h1 className="article-title">{a.title}</h1>
        <div className="article-meta">
          {a.author?.name && <span>By <b>{a.author.name}</b></span>}
          {a.publishedAt && <span>{fmtDate(a.publishedAt)}</span>}
          {a.readMinutes && <span>{a.readMinutes} min read</span>}
        </div>

        {a.coverImage && (
          <div className="article-cover"><CarImage url={a.coverImage} alt={a.title} /></div>
        )}

        {a.summary && <p className="article-lead">{a.summary}</p>}

        <div className="prose" dangerouslySetInnerHTML={{ __html: a.content || "" }} />

        {a.tags.length > 0 && (
          <div className="article-tags search-tags">
            {a.tags.map((t) => <span key={t.id} className="chip">{t.title}</span>)}
          </div>
        )}

        {a.models.length > 0 && (
          <div className="article-cars card card-pad">
            <h5 className="side-h">Cars in this article</h5>
            <div className="search-tags">
              {a.models.map((m) => (
                <a key={m.id} className="chip" href={modelHref(m.brand.slug, m.slug, m.years[0])}>{m.brand.name} {m.name} →</a>
              ))}
            </div>
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className="wrap section" style={{ paddingTop: 20 }}>
          <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>Related {a.type === "review" ? "reviews" : "stories"}</h2></div>
          <div className="blog-grid">{related.map((r) => <ArticleCard key={r.id} a={r} />)}</div>
        </section>
      )}
    </>
  );
}
