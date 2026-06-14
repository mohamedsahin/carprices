import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfiniteCars } from "@/components/site/InfiniteCars";
import { CarImage } from "@/components/site/CarImage";
import { getBrand, listModels, allBrandSlugs, stripHtml } from "@/lib/cars";

export const revalidate = 86400;
export const dynamicParams = true;
type P = Promise<{ brand: string }>;

export async function generateStaticParams() {
  return (await allBrandSlugs()).map((brand) => ({ brand }));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { brand } = await params;
  const b = await getBrand(brand);
  if (!b) return { title: "Brand not found | CarPrices.ae" };
  return {
    title: b.metaTitle || `${b.name} Cars in UAE | Prices, Models & Specs - CarPrices.ae`,
    description: b.metaDescription || stripHtml(b.description).slice(0, 160) || `Explore all ${b.name} cars in the UAE — latest prices, models, specifications and the best dealer offers.`,
    alternates: { canonical: `/brands/${b.slug}` },
  };
}

export default async function BrandPage({ params, searchParams }: { params: P; searchParams: Promise<{ page?: string }> }) {
  const { brand } = await params;
  const { page: pageStr } = await searchParams;
  const b = await getBrand(brand);
  if (!b) notFound();
  const page = Number(pageStr) || 1;
  const { models, total, pages } = await listModels({ brand, page });
  const carsQuery = `brand=${encodeURIComponent(brand)}`;

  return (
    <>
      <div className="brand-hero">
        {b.coverUrl && <div className="brand-hero-bg"><CarImage url={b.coverUrl} alt={b.name} /></div>}
        <div className="wrap brand-hero-in">
          {b.logoUrl && (
            <div className="brand-logo-badge">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={b.logoUrl.startsWith("/") ? b.logoUrl : `/uploads/${b.logoUrl}`} alt={b.name} /></div>
          )}
          <div>
            <h1>{b.name}</h1>
            <p className="muted">{total} models available in the UAE</p>
          </div>
        </div>
      </div>

      {stripHtml(b.description) && (
        <div className="wrap" style={{ maxWidth: 820, paddingTop: 24 }}>
          <p className="muted" style={{ lineHeight: 1.7 }}>{stripHtml(b.description)}</p>
        </div>
      )}

      {stripHtml(b.brandSection) && (
        <div className="wrap" style={{ maxWidth: 820, paddingTop: 8 }}>
          <p className="muted" style={{ lineHeight: 1.7 }}>{stripHtml(b.brandSection)}</p>
        </div>
      )}

      <div className="wrap" style={{ padding: "26px 0 70px" }}>
        <div className="cat-toolbar"><div className="ct-count"><b>{total}</b> {b.name} models</div></div>
        <InfiniteCars initial={models} pages={pages} query={carsQuery} gridClass="cat-grid" />
      </div>
    </>
  );
}
