"use client";

// Self-contained light/dark toggle for the new pages. Shares the same
// localStorage key + html classes as the prototype's theme.js, so the theme
// is consistent across the whole site.
export function ThemeToggle() {
  const toggle = () => {
    const r = document.documentElement;
    const next = r.classList.contains("theme-light") ? "dark" : "light";
    r.classList.remove("theme-light", "theme-dark");
    r.classList.add("theme-" + next);
    try { localStorage.setItem("cp_theme", next); } catch {}
  };
  return (
    <button className="theme-toggle" data-theme-toggle onClick={toggle} aria-label="Toggle light/dark theme">
      <svg className="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      <svg className="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" /></svg>
    </button>
  );
}
