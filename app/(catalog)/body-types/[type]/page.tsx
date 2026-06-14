import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfiniteCars } from "@/components/site/InfiniteCars";
import { getBodyType, listModels, allBodyTypeSlugs } from "@/lib/cars";

export const revalidate = 86400;
export const dynamicParams = true;
type P = Promise<{ type: string }>;

export async function generateStaticParams() {
  return (await allBodyTypeSlugs()).map((type) => ({ type }));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { type } = await params;
  const bt = await getBodyType(type);
  if (!bt) return { title: "Not found | CarPrices.ae" };
  return {
    title: `${bt.name} Car Prices in UAE | Explore ${bt.name} Models - CarPrices.ae`,
    description: `Browse ${bt.name} cars in the UAE — compare prices, specs and the true cost to own across every ${bt.name.toLowerCase()} model.`,
    alternates: { canonical: `/body-types/${bt.slug}` },
  };
}

export default async function BodyTypePage({ params, searchParams }: { params: P; searchParams: Promise<{ page?: string }> }) {
  const { type } = await params;
  const { page: pageStr } = await searchParams;
  const bt = await getBodyType(type);
  if (!bt) notFound();
  const page = Number(pageStr) || 1;
  const { models, total, pages } = await listModels({ body: type, page });
  const carsQuery = `body=${encodeURIComponent(type)}`;

  return (
    <>
      <div className="wrap cat-head">
        <div className="eyebrow">Body type · UAE</div>
        <h1>{bt.name} cars in the UAE</h1>
        <p>Compare {total} {bt.name.toLowerCase()} models — prices, specs and the true cost to own.</p>
      </div>
      <div className="wrap" style={{ padding: "22px 0 70px" }}>
        <InfiniteCars initial={models} pages={pages} query={carsQuery} gridClass="cat-grid" />
      </div>
    </>
  );
}
