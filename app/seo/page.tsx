import type { Metadata } from "next";
import { loadPage } from "@/lib/loadPage";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "Best cars in the UAE by true cost · CarPrices.ae",
  description: "Cars in the UAE ranked by true cost to own — finance, fuel, insurance, Salik and depreciation.",
};

// SEO landing template — content varies by ?type= & ?val= read client-side.
export default function SeoPage() {
  return <SitePage page={loadPage("seo")} />;
}
