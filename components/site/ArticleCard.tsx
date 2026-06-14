import { CarImage } from "./CarImage";
import { articleHref } from "@/lib/format";
import type { ArticleCardData } from "@/lib/blog";

function fmtDate(d?: Date | null) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function ArticleCard({ a }: { a: ArticleCardData }) {
  const href = articleHref(a);
  const cat = a.categories[0]?.name;
  return (
    <article className="acard card card-hover">
      <a className="ac-media" href={href} aria-label={a.title}>
        <CarImage url={a.coverImage} alt={a.title} tag={cat || "Article"} />
        {cat && <span className="ac-cat">{cat}</span>}
      </a>
      <div className="ac-body">
        <h3 className="ac-title"><a href={href}>{a.title}</a></h3>
        {a.summary && <p className="ac-sum">{a.summary.slice(0, 120)}{a.summary.length > 120 ? "…" : ""}</p>}
        <div className="ac-meta">
          {a.author?.name && <span>{a.author.name}</span>}
          {a.publishedAt && <span>{fmtDate(a.publishedAt)}</span>}
          {a.readMinutes && <span>{a.readMinutes} min read</span>}
        </div>
      </div>
    </article>
  );
}
