import type { Metadata } from "next";
import { loadPage } from "@/lib/loadPage";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "Cost Calculator — CarPrices.ae",
  description: "Live UAE cost-of-ownership calculator: sticker price to true monthly cost.",
};

export default function CalculatorPage() {
  return <SitePage page={loadPage("calculator")} />;
}
