import { CarImage } from "./CarImage";
import { formatAED, modelHref } from "@/lib/format";
import type { CarCardModel } from "@/lib/cars";

function emiMonthly(p: number) {
  const P = p * 0.8, r = 0.05 / 12, n = 60;
  return (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

export function CarCard({ m }: { m: CarCardModel }) {
  const year = m.latestYear ?? m.years[0];
  const href = modelHref(m.brand.slug, m.slug, year);
  // trims are flagship-first; front the card with the high trim's image + specs
  const t = m.trims[0];
  const cover = m.featuredImage || m.trims.find((x) => x.featuredImage)?.featuredImage || null;
  const seats = t?.seatingCapacity?.replace(/\D+/g, "");
  const hasPrice = m.minPrice && m.minPrice > 0;
  const priceRange = hasPrice && m.maxPrice && m.maxPrice > m.minPrice!
    ? `${formatAED(m.minPrice)} – ${formatAED(m.maxPrice)}`
    : formatAED(m.minPrice);

  return (
    <article className="vcard">
      <a className="vcard-media" href={href} aria-label={`${m.brand.name} ${m.name}`}>
        <CarImage url={cover} alt={`${m.brand.name} ${m.name}`} tag={`${m.brand.name} ${m.name}`} fit="contain" />
        {t?.isElectric && <span className="vcard-badge">Electric</span>}
        <span className="vcard-fav" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 14c1.5-1.5 3-3.4 3-5.5A4.5 4.5 0 0 0 14.5 5c-1 0-2 .5-2.5 1.2C11.5 5.5 10.5 5 9.5 5A4.5 4.5 0 0 0 2 8.5C2 10.6 3.5 12.5 5 14l7 7Z" /></svg>
        </span>
      </a>
      <a className="vcard-body" href={href}>
        <div className="vcard-mk">{m.brand.name} · {m.bodyType?.name || "New car"}</div>
        <h3 className="vcard-nm">{m.name}</h3>
        <div className="vcard-spec">
          {[t?.fuelType, t?.power ? `${Math.round(t.power)} hp` : null, seats ? `${seats} seats` : null, year].filter(Boolean).join(" · ")}
        </div>
        <div className="vcard-foot">
          <div className="vcard-price">{hasPrice ? <><span>AED </span>{priceRange}</> : "Price on request"}</div>
          {hasPrice ? <div className="vcard-tc">from ~AED {formatAED(emiMonthly(m.minPrice!))}/mo</div> : null}
        </div>
      </a>
    </article>
  );
}
