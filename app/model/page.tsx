import type { Metadata } from "next";
import { loadPage } from "@/lib/loadPage";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "Toyota Land Cruiser 2025 — UAE price, true cost & dealer offers · CarPrices.ae",
  description: "2025 Toyota Land Cruiser UAE price, true cost to own, specs and the best offers from authorised dealers.",
};

export default function ModelPage() {
  return <SitePage page={loadPage("model")} />;
}
