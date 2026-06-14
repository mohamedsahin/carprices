import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CarImage } from "@/components/site/CarImage";
import { getTrimDetail, formatAED, img, modelHref } from "@/lib/cars";

export const revalidate = 86400;
export const dynamicParams = true;
type P = Promise<{ brand: string; year: string; model: string; trim: string }>;

function emiMonthly(p: number, down = 0.2, apr = 0.05, years = 5) {
  const P = p * (1 - down), r = apr / 12, n = years * 12;
  return r ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P / n;
}

const FEATURES: [string, string][] = [
  ["haveAppleCarPlay", "Apple CarPlay"], ["haveAndroidAuto", "Android Auto"], ["haveRearSeatEntertainment", "Rear-seat entertainment"],
  ["haveClimateControl", "Climate control"], ["haveCooledSeats", "Ventilated seats"], ["haveLeatherInterior", "Leather interior"],
  ["haveCruiseControl", "Cruise control"], ["haveAdaptiveCruiseControl", "Adaptive cruise"], ["haveLaneChangeAssist", "Lane-change assist"],
  ["have360ParkingCamera", "360° camera"], ["haveRearParkingCamera", "Rear camera"], ["haveFrontParkAssist", "Front park assist"],
  ["haveRearParkAssist", "Rear park assist"], ["haveAbs", "ABS"], ["haveFrontAirbags", "Front airbags"], ["haveSideAirbags", "Side airbags"],
];

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { brand, model, trim } = await params;
  const t = await getTrimDetail(brand, model, trim);
  if (!t) return { title: "Variant not found | CarPrices.ae" };
  const b = t.model.brand;
  const title = t.metaTitle || `${t.year ?? ""} ${b.name} ${t.model.name} ${t.name} Price & Specs in UAE - CarPrices.ae`.trim();
  return {
    title,
    description: t.metaDescription || `${b.name} ${t.model.name} ${t.name}${t.price ? ` priced at AED ${formatAED(t.price)}` : ""} — full specifications, features and dealer offers in the UAE.`,
    alternates: { canonical: `/brands/${b.slug}/${t.year}/${t.model.slug}/${t.slug}` },
  };
}

export default async function TrimPage({ params }: { params: P }) {
  const { brand, model, trim } = await params;
  const t = await getTrimDetail(brand, model, trim);
  if (!t) notFound();
  const b = t.model.brand;
  const gallery = [t.featuredImage, ...t.galleryImages].filter(Boolean) as string[];
  const emi = t.price ? emiMonthly(t.price) : null;
  const siblings = t.model.trims.filter((x) => x.id !== t.id).slice(0, 6);

  const specs: [string, string | null][] = [
    ["Engine", t.engine || (t.isElectric ? "Electric motor" : null)],
    ["Power", t.power ? `${Math.round(t.power)} hp` : null],
    ["Torque", t.torque || null],
    ["Transmission", t.transmission || null],
    ["Gearbox", t.gearBox || null],
    ["Drivetrain", t.drive || null],
    ["Fuel", t.fuelType || null],
    ["Cylinders", t.cylinders || null],
    ["0–100 km/h", t.zeroToHundred ? `${t.zeroToHundred}s` : null],
    ["Top speed", t.topSpeed ? `${t.topSpeed} km/h` : null],
    ["Fuel economy", t.fuelConsumption ? `${t.fuelConsumption} L/100km` : null],
    ["Range", t.range ? `${t.range} km` : null],
    ["Battery", t.batteryCapacity || null],
    ["Seats", t.seatingCapacity || null],
    ["Doors", t.doors ? String(t.doors) : null],
    ["Cargo", t.cargoSpace || null],
    ["Length", t.length ? `${t.length} mm` : null],
    ["Wheelbase", t.wheelbase ? `${t.wheelbase} mm` : null],
    ["Weight", t.weight ? `${t.weight} kg` : null],
    ["Fuel tank", t.fuelTankSize || null],
  ];
  const feats = FEATURES.filter(([k]) => (t as unknown as Record<string, boolean>)[k]);

  // admin-defined flexible layer
  const fmtCustom = (type: string, value: string, unit?: string | null) =>
    type === "boolean" ? (value === "true" ? "Yes" : "No") : `${value}${unit ? ` ${unit}` : ""}`;
  const customSpecs = [...t.customSpecs]
    .sort((a, b) => a.specDef.order - b.specDef.order)
    .map((s) => [s.specDef.name, fmtCustom(s.specDef.type, s.value, s.specDef.unit)] as [string, string]);
  const customFeats = t.customFeatures.map((f) => f.featureDef.name);
  const customFields = t.customFields.map((f) => [f.fieldDef.name, fmtCustom(f.fieldDef.type, f.value)] as [string, string]);

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Car",
    name: `${t.year} ${b.name} ${t.model.name} ${t.name}`,
    brand: { "@type": "Brand", name: b.name },
    vehicleTransmission: t.transmission, fuelType: t.fuelType,
    image: img(gallery[0]) || undefined,
    ...(t.price ? { offers: { "@type": "Offer", priceCurrency: "AED", price: Math.round(t.price) } } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="wrap vdp-head">
        <div className="vdp-crumb">
          <a href="/search-cars">New Cars</a> / <a href={`/brands/${b.slug}`}>{b.name}</a> / <a href={modelHref(b.slug, t.model.slug, t.year)}>{t.year} {t.model.name}</a> / {t.name}
        </div>
        <h1 style={{ fontSize: "var(--t-h2)" }}>{t.year} {b.name} {t.model.name} <span className="muted">{t.name}</span></h1>
      </div>

      <div className="wrap vdp-grid">
        <div>
          <div className="vdp-main">
            <CarImage url={gallery[0]} alt={`${b.name} ${t.model.name} ${t.name}`} tag={`${b.name} ${t.model.name}`} fit="contain" />
            {t.isElectric && <span className="pbadge good" style={{ position: "absolute", top: 12, left: 12 }}>Electric</span>}
          </div>

          {t.keyFeatures && t.keyFeatures.length > 0 && (
            <section className="section" style={{ paddingTop: 36 }}>
              <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>Key highlights</h2></div>
              <div className="feat-grid">
                {t.keyFeatures.map((k, i) => (
                  <div className="ft" key={i}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>{k}</div>
                ))}
              </div>
            </section>
          )}

          <section className="section" style={{ paddingTop: t.keyFeatures && t.keyFeatures.length ? 0 : 36 }}>
            <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>Full specifications</h2></div>
            <div className="spec-grid">
              {[...specs.filter(([, v]) => v) as [string, string][], ...customSpecs, ...customFields].map(([k, v]) => (
                <div className="spec-cell" key={k}><div className="sk">{k}</div><div className="sv">{v}</div></div>
              ))}
            </div>
          </section>

          {(feats.length > 0 || customFeats.length > 0) && (
            <section className="section" style={{ paddingTop: 0 }}>
              <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>Features</h2></div>
              <div className="feat-grid">
                {feats.map(([k, label]) => (
                  <div className="ft" key={k}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>{label}</div>
                ))}
                {customFeats.map((label, i) => (
                  <div className="ft" key={`c${i}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>{label}</div>
                ))}
              </div>
            </section>
          )}

          {siblings.length > 0 && (
            <section className="section" style={{ paddingTop: 0 }}>
              <div className="section-head"><h2 style={{ fontSize: "var(--t-h3)" }}>Other variants</h2></div>
              <div className="trim-list">
                {siblings.map((s) => (
                  <a className="trim-row" key={s.id} href={`/brands/${b.slug}/${s.year}/${t.model.slug}/${s.slug}`}>
                    <div><div className="tr-nm">{s.name}</div><div className="tr-meta">{s.year ? <span>{s.year}</span> : null}{s.power ? <span>{Math.round(s.power)} hp</span> : null}{s.fuelType ? <span>{s.fuelType}</span> : null}</div></div>
                    <div className="tr-price aed">{s.price ? `AED ${formatAED(s.price)}` : "—"}</div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="leadcard card">
          <div className="lc-mk">{b.name} {t.model.name}</div>
          <h2 style={{ fontSize: "var(--t-h3)", margin: "4px 0 2px" }}>{t.name}</h2>
          <div className="priceblock">
            <div><div className="pb-from">Price</div><div className="pb-amt aed">{t.price ? `AED ${formatAED(t.price)}` : "On request"}</div></div>
            {emi && <div className="pb-true"><div className="pt-v aed">AED {formatAED(emi)}/mo</div><div className="pt-k">est. finance</div></div>}
          </div>
          <div className="lead-ctas">
            <a className="btn btn-primary" href="/concierge">Get best price</a>
            <div className="lead-mini">
              <a className="btn btn-ghost btn-sm" href="/calculator">Finance</a>
              <a className="btn btn-ghost btn-sm" href="/concierge">Test drive</a>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
