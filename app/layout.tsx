import type { Metadata } from "next";
import "./globals.css";
import { SiteBranding } from "@/components/site/SiteBranding";

export const metadata: Metadata = {
  metadataBase: new URL("https://carprices.ae"),
  title: "CarPrices.ae — New cars in the UAE, priced honestly",
  description:
    "Find a new car in the UAE, see what it really costs to own, and get the best price from authorised dealers — plus finance, insurance and trade-in in one place.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="theme-light" suppressHydrationWarning>
      <head>
        {/* no-flash theme: apply persisted light/dark before paint */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('cp_theme')||'light';var r=document.documentElement;r.classList.remove('theme-light','theme-dark');r.classList.add(t==='light'?'theme-light':'theme-dark');}catch(e){}})();",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700;800;900&family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        {/* design system — shared by the prototype pages and the new DB-backed pages */}
        <link rel="stylesheet" href="/css/tokens.css" />
        <link rel="stylesheet" href="/css/app.css" />
        <link rel="stylesheet" href="/css/market.css" />
        <link rel="stylesheet" href="/css/mobile.css" />
        {/* AI bridge: defines window.claude.complete → /api/ai (falls back locally if AI is off) */}
        <script src="/js/ai-bridge.js" />
        {/* Site-wide AI concept on real data: cost engine + car feed + lead modal +
            WhatsApp + chatbot. `defer` preserves order; each guards against double-init. */}
        <script defer src="/js/costmodel.js" />
        <script defer src="/js/cars.js" />
        <script defer src="/js/leads.js" />
        <script defer src="/js/whatsapp.js" />
        <script defer src="/js/chatbot.js" />
      </head>
      <body suppressHydrationWarning>
        <SiteBranding />
        {children}
      </body>
    </html>
  );
}
