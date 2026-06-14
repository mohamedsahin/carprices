import type { Metadata } from "next";
import { loadPage } from "@/lib/loadPage";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "Dashboard — manage listings, leads & SEO · CarPrices.ae",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <SitePage page={loadPage("dashboard")} />;
}
