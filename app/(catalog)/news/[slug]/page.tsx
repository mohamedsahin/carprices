import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/site/ArticleView";
import { getArticle, relatedArticles, allArticleSlugs } from "@/lib/blog";
import { img } from "@/lib/cars";

export const revalidate = 86400;
export const dynamicParams = true;
type P = Promise<{ slug: string }>;

export async function generateStaticParams() {
  const all = await allArticleSlugs();
  return all.filter((a) => a.type === "news").slice(0, 80).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return { title: "Article not found | CarPrices.ae" };
  const cover = img(a.coverImage);
  return {
    title: `${a.metaTitle || a.title} | CarPrices.ae`,
    description: a.summary || undefined,
    alternates: { canonical: `/news/${a.slug}` },
    openGraph: { title: a.title, description: a.summary || undefined, type: "article", images: cover ? [cover] : [] },
  };
}

export default async function NewsArticlePage({ params }: { params: P }) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a || !a.publishedAt || a.type !== "news") notFound();
  const related = await relatedArticles(a);
  return <ArticleView a={a} related={related} />;
}
