import type { Metadata } from "next";
import { loadPage } from "@/lib/loadPage";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "AI Car Finder — describe your life, get the right car · CarPrices.ae",
  description: "Tell our AI how you drive and what you need. It matches the UAE's new cars and ranks them by true cost to own.",
};

export default function ConciergePage() {
  return <SitePage page={loadPage("concierge")} />;
}
