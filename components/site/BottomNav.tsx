"use client";

import { usePathname } from "next/navigation";

const ICON = {
  home: <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  car: (
    <>
      <path d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5.2h7a2 2 0 0 1 1.9 1.4L19 11" />
      <rect x="3.2" y="11" width="17.6" height="6" rx="1.6" />
      <circle cx="7.5" cy="17.4" r="1.4" />
      <circle cx="16.5" cy="17.4" r="1.4" />
    </>
  ),
  ai: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />,
  compare: <path d="M6 20v-5M12 20V4M18 20v-9" />,
  news: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </>
  ),
};

const TABS = [
  { href: "/", label: "Home", icon: ICON.home, match: (p: string) => p === "/" },
  { href: "/search-cars", label: "Cars", icon: ICON.car, match: (p: string) => p.startsWith("/search-cars") || p.startsWith("/brands") || p.startsWith("/body-types") },
  { href: "/concierge", label: "AI Finder", icon: ICON.ai, center: true, match: (p: string) => p === "/concierge" },
  { href: "/compare", label: "Compare", icon: ICON.compare, match: (p: string) => p === "/compare" },
  { href: "/news", label: "News", icon: ICON.news, match: (p: string) => p.startsWith("/news") || p.startsWith("/reviews") },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="app-tabbar" aria-label="Primary">
      {TABS.map((t) => {
        const active = t.match(pathname);
        return (
          <a key={t.href} href={t.href} className={`app-tab${t.center ? " app-tab-center" : ""}${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
            <span className="att-ico">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{t.icon}</svg>
            </span>
            <span className="att-lbl">{t.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
