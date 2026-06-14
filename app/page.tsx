import { loadPage } from "@/lib/loadPage";
import { SitePage } from "@/components/SitePage";

// The original concept homepage (cinematic hero + AI Car Finder funnel, lead bar,
// how-it-works, fuel debate, guides, theme toggle). Runs on the real car feed
// (window.CARS is generated from the database).
export default function HomePage() {
  return <SitePage page={loadPage("index")} />;
}
