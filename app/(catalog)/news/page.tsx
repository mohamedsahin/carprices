import type { Metadata } from "next";
import { BlogIndex } from "@/components/site/BlogIndex";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Car News in UAE | Latest Automotive Updates - CarPrices.ae",
  description: "The latest car news in the UAE — new launches, price updates, and automotive insights from the Emirates market.",
  alternates: { canonical: "/news" },
};

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ page?: string; category?: string }> }) {
  const sp = await searchParams;
  return (
    <BlogIndex
      type="news"
      page={Number(sp.page) || 1}
      category={sp.category}
      basePath="/news"
      heading="Car News in the UAE"
      sub="New launches, price updates and automotive insights from across the Emirates."
    />
  );
}
