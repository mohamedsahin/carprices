import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { href: "/search-cars", label: "Buy New" },
  { href: "/concierge", label: "AI Finder", ai: true },
  { href: "/compare", label: "Compare" },
  { href: "/calculator", label: "Car Finance" },
  { href: "/news", label: "News" },
];

export function Header() {
  return (
    <header className="nav">
      <div className="wrap nav-inner">
        <a href="/" className="nav-logo" aria-label="CarPrices.ae home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-light" src="/logo-white.png" alt="CarPrices.ae" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-dark" src="/logo.png" alt="CarPrices.ae" />
        </a>
        <nav className="nav-links">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className={n.ai ? "ai-link" : undefined}>
              {n.ai && (
                <span className="ai-spark">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
                  </svg>
                </span>
              )}
              {n.label}
            </a>
          ))}
        </nav>
        <div className="nav-spacer" />
        <div className="nav-actions">
          <ThemeToggle />
          <button className="btn btn-solid btn-sm nav-mobile-cta" data-lead="tradein">Sell your car</button>
        </div>
      </div>
    </header>
  );
}
