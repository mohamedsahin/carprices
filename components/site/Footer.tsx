export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-white.png" alt="CarPrices.ae" />
            <p>The UAE&apos;s new-car marketplace — real prices, true cost to own, and the best offers from authorised dealers.</p>
          </div>
          <div className="footer-col">
            <h5>Discover</h5>
            <a href="/search-cars">New Cars</a>
            <a href="/compare">Compare Cars</a>
            <a href="/calculator">Loan Calculator</a>
            <a href="/concierge">AI Car Finder</a>
          </div>
          <div className="footer-col">
            <h5>Content</h5>
            <a href="/news">Car News</a>
            <a href="/reviews">Reviews</a>
          </div>
          <div className="footer-col">
            <h5>Company</h5>
            <a href="/about">About</a>
            <a href="/contact-us">Contact</a>
            <a href="/privacy">Privacy</a>
            <a href="/terms-and-conditions">Terms</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} CarPrices.ae — All rights reserved.</span>
          <span>Made in the UAE</span>
        </div>
      </div>
    </footer>
  );
}
