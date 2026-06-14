import type { Metadata } from "next";
import { BlogIndex } from "@/components/site/BlogIndex";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "UAE Car Reviews | In-Depth Analysis & Ratings - CarPrices.ae",
  description: "Expert UAE car reviews — in-depth analysis, ratings and real-world opinions to help you choose your next new car.",
  alternates: { canonical: "/reviews" },
};

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ page?: string; category?: string }> }) {
  const sp = await searchParams;
  return (
    <BlogIndex
      type="review"
      page={Number(sp.page) || 1}
      category={sp.category}
      basePath="/reviews"
      heading="UAE Car Reviews"
      sub="In-depth analysis, ratings and real-world opinions on the cars you're considering."
    />
  );
}
