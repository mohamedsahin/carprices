import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CarImage } from "@/components/site/CarImage";
import { getModelDetail, allModelPaths, formatAED, img } from "@/lib/cars";

export const revalidate = 86400; // 1 day ISR
export const dynamicParams = true;

type Params = Promise<{ brand: string; year: string; model: string }>;

export async function generateStaticParams() {
  return allModelPaths(60); // prerender the featured models; the rest render on-demand
}

function emiMonthly(principal: number, downPct = 0.2, apr = 0.05, years = 5) {
  const P = principal * (1 - downPct);
  const r = apr / 12;
  const n = years * 12;
  return r ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P / n;
}

const FEATURES: { key: string; label: string }[] = [
  { key: "haveAppleCarPlay", label: "Apple CarPlay" },
  { key: "haveAndroidAuto", label: "Android Auto" },
  { key: "haveRearSeatEntertainment", label: "Rear-seat entertainment" },
  { key: "haveClimateControl", label: "Climate control" },
  { key: "haveCooledSeats", label: "Ventilated seats" },
  { key: "haveLeatherInterior", label: "Leather interior" },
  { key: "haveCruiseControl", label: "Cruise control" },
  { key: "haveAdaptiveCruiseControl", label: "Adaptive cruise control" },
  { key: "haveLaneChangeAssist", label: "Lane-change assist" },
  { key: "have360ParkingCamera", label: "360° camera" },
  { key: "haveRearParkingCamera", label: "Rear camera" },
  { key: "haveFrontParkAssist", label: "Front park assist" },
  { key: "haveRearParkAssist", label: "Rear park assist" },
  { key: "haveAbs", label: "ABS" },
  { key: "haveFrontAirbags", label: "Front airbags" },
  { key: "haveSideAirbags", label: "Side airbags" },
];

async function load(p: Params) {
  const { brand, year, model } = await p;
  const m = await getModelDetail(brand, model);
  if (!m) return null;
  const yearNum = /^\d{4}$/.test(year) ? Number(year) : m.years[0];
  const trims = m.trims.filter((t) => t.year === yearNum);
  const list = trims.length ? trims : m.trims;
  const rep = [...list].sort((a, b) => Object.values(b).filter(Boolean).length - Object.values(a).filter(Boolean).length)[0] || list[0];
  const prices = list.map((t) => t.price).filter((x): x is number => x != null && x > 0);
  const gallery = [...new Set(list.flatMap((t) => [t.featuredImage, ...t.galleryImages]).filter(Boolean) as string[])].slice(0, 8);
  if (!gallery.length && m.featuredImage) gallery.push(m.featuredImage);
  return { m, yearNum, list, rep, min: prices.length ? Math.min(...prices) : null, max: prices.length ? Math.max(...prices) : null, gallery };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const d = await load(params);
  if (!d) return { title: "Car not found | CarPrices.ae" };
  const { m, yearNum, min } = d;
  const title = m.metaTitle || `${yearNum} ${m.brand.name} ${m.name} Price in UAE | Variants, Specs & Features - CarPrices.ae`;
  const desc = `${yearNum} ${m.brand.name} ${m.name} UAE price${min ? ` from AED ${formatAED(min)}` : ""}, true cost to own, full specifications, variants and the best offers from authorised dealers.`;
  const cover = img(d.gallery[0]);
  return {
    title,
    description: desc,
    alternates: { canonical: `/brands/${m.brand.slug}/${yearNum}/${m.slug}` },
    openGraph: { title, description: desc, images: cover ? [cover] : [] },
  };
}

export default async function ModelPage({ params }: { params: Params }) {
  const d = await load(params);
  if (!d) notFound();
  const { m, yearNum, list, rep, min, max, gallery } = d;
  const emi = min ? emiMonthly(min) : null;
  const specs: [string, string | null][] = [
    ["Engine", rep?.engine || (rep?.isElectric ? "Electric" : null)],
    ["Power", rep?.power ? `${Math.round(rep.power)} hp` : null],
    ["Torque", rep?.torque || null],
    ["Transmission", rep?.transmission || null],
    ["Drivetrain", rep?.drive || null],
    ["Fuel", rep?.fuelType || null],
    ["0–100 km/h", rep?.zeroToHundred ? `${rep.zeroToHundred}s` : null],
    ["Seats", rep?.seatingCapacity || null],
  ];
  const feats = rep ? FEATURES.filter((f) => (rep as unknown as Record<string, boolean>)[f.key]) : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Car",
    name: `${yearNum} ${m.brand.name} ${m.name}`,
    brand: { "@type": "Brand", name: m.brand.name },
    bodyType: m.bodyType?.name,
    image: img(gallery[0]) || undefined,
    ...(min ? { offers: { "@type": "AggregateOffer", priceCurrency: "AED", lowPrice: Math.round(min), highPrice: Math.round(max || min), offerCount: list.length } } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="wrap vdp-head">
        <div className="vdp-crumb">
          <a href="/search-cars">New Cars</a> / <a href={`/brands/${m.brand.slug}`}>{m.brand.name}</a> / {yearNum} {m.name}
        </div>
        <h1 style={{ fontSize: "var(--t-h2)" }}>{yearNum} {m.brand.name} {m.name} <span className="muted">Price in UAE</span></h1>
      </div>

      <div className="wrap vdp-grid">
        <div>
          <div className="vdp-gallery">
            <div className="vdp-main">
              <CarImage url={gallery[0]} alt={`${m.brand.name} ${m.name}`} tag={`${m.brand.name} ${m.name}`} fit="contain" />
              {rep?.isElectric && <span className="pbadge good" style={{ position: "absolute", top: 12, left: 12 }}>Electric</span>}
            </div>
            {gallery.length > 1 && (
              <div className="vdp-thumbs">
                {gallery.slice(1, 6).map((g, i) => (
                  <div className="vdp-thumb" key={i}><CarImage url={g} alt={`${m.name} ${i + 2}`} fit="contain" /></div>
                ))}
              </div>
            )}
          </div>

          <section className="section" style={{ paddingTop: 40 }}>
            <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>Specifications</h2></div>
            <div className="spec-grid">
              {specs.filter(([, v]) => v).map(([k, v]) => (
                <div className="spec-cell" key={k}><div className="sk">{k}</div><div className="sv">{v}</div></div>
              ))}
            </div>
          </section>

          <section className="section" style={{ paddingTop: 0 }}>
            <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>{list.length} Variants &amp; pricing</h2></div>
            <div className="trim-list">
              {list.map((t) => (
                <div className="trim-row" key={t.id}>
                  <div>
                    <div className="tr-nm">{t.name}</div>
                    <div className="tr-meta">
                      {t.power ? <span>{Math.round(t.power)} hp</span> : null}
                      {t.fuelType ? <span>{t.fuelType}</span> : null}
                      {t.transmission ? <span>{t.transmission}</span> : null}
                      {t.seatingCapacity ? <span>{t.seatingCapacity}</span> : null}
                    </div>
                  </div>
                  <div className="tr-price aed">{t.price ? `AED ${formatAED(t.price)}` : "—"}</div>
                </div>
              ))}
            </div>
          </section>

          {feats.length > 0 && (
            <section className="section" style={{ paddingTop: 0 }}>
              <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>Features &amp; highlights</h2></div>
              <div className="feat-grid">
                {feats.map((f) => (
                  <div className="ft" key={f.key}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    {f.label}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* sticky lead card */}
        <aside className="leadcard card">
          <div className="lc-mk">{m.brand.name} · {m.bodyType?.name || "New car"}</div>
          <h2 style={{ fontSize: "var(--t-h3)", margin: "4px 0 2px" }}>{m.name}</h2>
          <div className="priceblock">
            <div>
              <div className="pb-from">Starting from</div>
              <div className="pb-amt aed">{min && min > 0 ? `AED ${formatAED(min)}` : "On request"}</div>
            </div>
            {emi && (
              <div className="pb-true">
                <div className="pt-v aed">AED {formatAED(emi)}/mo</div>
                <div className="pt-k">est. finance</div>
              </div>
            )}
          </div>
          <div className="lead-ctas">
            <a className="btn btn-primary" href="/concierge">Get best price</a>
            <div className="lead-mini">
              <a className="btn btn-ghost btn-sm" href="/calculator">Finance</a>
              <a className="btn btn-ghost btn-sm" href="/concierge">Test drive</a>
            </div>
          </div>
          <div className="lead-trust">
            <div className="ltr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>Authorised dealers only</div>
            <div className="ltr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>No obligation · free quotes</div>
          </div>
        </aside>
      </div>
    </>
  );
}
