import { prisma } from "@/lib/prisma";

const PAGE = 12;

export { articleHref } from "@/lib/format";

const cardSelect = {
  id: true, title: true, slug: true, summary: true, coverImage: true, type: true,
  readMinutes: true, publishedAt: true,
  author: { select: { name: true } },
  categories: { select: { name: true, slug: true }, take: 1 },
} as const;

export async function listArticles({ type, page = 1, category }: { type?: string; page?: number; category?: string }) {
  const where = {
    publishedAt: { not: null },
    ...(type ? { type } : {}),
    ...(category ? { categories: { some: { slug: category } } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE,
      take: PAGE,
      select: cardSelect,
    }),
  ]);
  return { total, page, pages: Math.ceil(total / PAGE), items };
}

export type ArticleCardData = Awaited<ReturnType<typeof listArticles>>["items"][number];

export async function getArticle(slug: string) {
  return prisma.article.findUnique({
    where: { slug },
    include: { author: true, categories: true, tags: true, models: { include: { brand: true } } },
  });
}

export async function relatedArticles(a: { id: number; type: string; categories: { id: number }[] }) {
  return prisma.article.findMany({
    where: {
      type: a.type, id: { not: a.id }, publishedAt: { not: null },
      ...(a.categories.length ? { categories: { some: { id: { in: a.categories.map((c) => c.id) } } } } : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: 4,
    select: cardSelect,
  });
}

export async function popularCategories(type?: string, take = 8) {
  return prisma.category.findMany({
    where: { articles: { some: { publishedAt: { not: null }, ...(type ? { type } : {}) } } },
    select: { name: true, slug: true },
    orderBy: { articles: { _count: "desc" } },
    take,
  });
}

export async function allArticleSlugs() {
  return prisma.article.findMany({
    where: { publishedAt: { not: null } },
    select: { slug: true, type: true, updatedAt: true },
  });
}
