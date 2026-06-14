"use client";

import { useEffect, useState } from "react";

type Config = {
  accent?: string; accent600?: string; accent700?: string; accentGlow?: string; edges?: string;
  campActive?: boolean; campLabel?: string; campCta?: string; campEmoji?: string; campHref?: string;
};

// Applies the DB-driven brand accent/edges globally + renders the active promo banner.
export function SiteBranding() {
  const [c, setC] = useState<Config | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((cfg: Config) => {
        setC(cfg);
        const r = document.documentElement.style;
        if (cfg.accent) {
          r.setProperty("--accent", cfg.accent);
          r.setProperty("--accent-600", cfg.accent600 || cfg.accent);
          r.setProperty("--accent-700", cfg.accent700 || cfg.accent);
          if (cfg.accentGlow) r.setProperty("--accent-glow", cfg.accentGlow);
        }
        if (cfg.edges === "sharp") {
          r.setProperty("--r-sm", "2px"); r.setProperty("--r-md", "4px"); r.setProperty("--r-lg", "6px"); r.setProperty("--r-xl", "8px");
        }
        try { if (sessionStorage.getItem("cp_camp_dismiss") === cfg.campLabel) setDismissed(true); } catch {}
      })
      .catch(() => {});
  }, []);

  if (!c || !c.campActive || !c.campLabel || dismissed) return null;
  return (
    <div className="cp-campaign-banner">
      <span className="cpb-txt">{c.campEmoji ? c.campEmoji + " " : ""}{c.campLabel}</span>
      {c.campCta && <a className="cpb-cta" href={c.campHref || "/search-cars"}>{c.campCta} →</a>}
      <button className="cpb-x" aria-label="Dismiss" onClick={() => { setDismissed(true); try { sessionStorage.setItem("cp_camp_dismiss", c.campLabel || ""); } catch {} }}>✕</button>
    </div>
  );
}
