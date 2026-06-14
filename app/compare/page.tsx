import type { Metadata } from "next";
import { loadPage } from "@/lib/loadPage";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "EV vs Hybrid vs Petrol — true 5-year cost · CarPrices.ae",
  description: "Side-by-side UAE cost of ownership for electric, hybrid and petrol over 3 or 5 years.",
};

export default function ComparePage() {
  return <SitePage page={loadPage("compare")} />;
}
