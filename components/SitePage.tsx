"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { LoadedPage } from "@/lib/loadPage";

/**
 * Renders a prototype page faithfully: injects its <style> + body HTML, then
 * loads every script in original order (external awaited) and dispatches a
 * synthetic DOMContentLoaded + load so the site's vanilla modules (which init
 * on those events) run correctly even though React mounted after the fact.
 *
 * On top of the injected page we render an app-style bottom tab bar (shown only
 * on phones/tablets via mobile.css) so the site feels like a native mobile app.
 *
 * Internal links in the injected HTML are plain <a href="/route"> — they cause
 * normal full-page navigations, so each route boots cleanly with no leftover
 * singletons (chatbot, WhatsApp, etc.).
 */

type Tab = {
  href: string;
  label: string;
  match: (p: string) => boolean;
  center?: boolean;
  icon: React.ReactNode;
};

const TABS: Tab[] = [
  {
    href: "/",
    label: "Home",
    match: (p) => p === "/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    href: "/browse",
    label: "Buy",
    match: (p) => p === "/browse" || p === "/model",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5.2h7a2 2 0 0 1 1.9 1.4L19 11" />
        <rect x="3.2" y="11" width="17.6" height="6" rx="1.6" />
        <circle cx="7.5" cy="17.4" r="1.4" />
        <circle cx="16.5" cy="17.4" r="1.4" />
      </svg>
    ),
  },
  {
    href: "/concierge",
    label: "AI Finder",
    match: (p) => p === "/concierge",
    center: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
      </svg>
    ),
  },
  {
    href: "/compare",
    label: "Compare",
    match: (p) => p === "/compare",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 20v-5M12 20V4M18 20v-9" />
      </svg>
    ),
  },
  {
    href: "/calculator",
    label: "Costs",
    match: (p) => p === "/calculator",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="3" width="14" height="18" rx="2.2" />
        <path d="M8.5 7h7" />
        <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
      </svg>
    ),
  },
];

export function SitePage({ page }: { page: LoadedPage }) {
  const ref = useRef<HTMLDivElement>(null);
  const ran = useRef(false);
  const pathname = usePathname();
  // The admin dashboard has its own navigation; keep the consumer tab bar off it.
  const showTabs = pathname !== "/dashboard";

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    // apply the prototype's <body> classes
    const added = page.bodyClass.split(/\s+/).filter(Boolean);
    added.forEach((c) => document.body.classList.add(c));

    let cancelled = false;
    const appended: HTMLScriptElement[] = [];

    function loadExternal(src: string) {
      return new Promise<void>((resolve) => {
        const s = document.createElement("script");
        s.src = src;
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => resolve();
        document.body.appendChild(s);
        appended.push(s);
      });
    }
    function runInline(code: string) {
      const s = document.createElement("script");
      s.textContent = code;
      document.body.appendChild(s);
      appended.push(s);
    }

    (async () => {
      for (const sc of page.scripts) {
        if (cancelled) return;
        if (sc.src) await loadExternal(sc.src);
        else if (sc.code) runInline(sc.code);
      }
      // let the vanilla modules' DOMContentLoaded/load handlers fire
      document.dispatchEvent(new Event("DOMContentLoaded", { bubbles: true }));
      window.dispatchEvent(new Event("load"));
    })();

    return () => {
      cancelled = true;
      appended.forEach((s) => s.parentNode && s.parentNode.removeChild(s));
      added.forEach((c) => document.body.classList.remove(c));
    };
  }, [page]);

  return (
    <>
      {/* design-system CSS from /public/css — React 19 hoists these to <head>
          and preserves insertion order (tokens → app → market) */}
      {page.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="site" />
      ))}
      <style dangerouslySetInnerHTML={{ __html: page.styles }} />
      <div ref={ref} dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />

      {/* App-style bottom tab bar — visible only on phones/tablets (mobile.css) */}
      {showTabs && (
        <nav className="app-tabbar" aria-label="Primary">
          {TABS.map((t) => {
            const active = t.match(pathname);
            return (
              <a
                key={t.href}
                href={t.href}
                className={`app-tab${t.center ? " app-tab-center" : ""}${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="att-ico">{t.icon}</span>
                <span className="att-lbl">{t.label}</span>
              </a>
            );
          })}
        </nav>
      )}
    </>
  );
}
