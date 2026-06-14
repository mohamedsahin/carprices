# CarPrices.ae — Full Platform (Next.js 15 + TypeScript)

The complete CarPrices.ae platform — UAE new-car marketplace with a **true
cost-to-own** engine, AI tooling, lead capture, SEO landing pages and a full
admin dashboard — packaged as a **Next.js 15 (App Router) + TypeScript** app.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Node 18.18+ (Node 20+ recommended).

---

## Routes

| URL | Page |
|---|---|
| `/` | Home — hero with embedded AI Car Finder funnel, lead hooks, popular cars, SEO guides |
| `/browse` | Marketplace — filters, sort, grid/list, lead CTAs |
| `/model` | Car detail (VDP) — gallery, trims, specs, true-cost engine, **AI Price Check**, **AI FAQ**, dealer offers |
| `/compare` | EV vs Hybrid vs Petrol cost comparison |
| `/calculator` | Live true-cost-of-ownership calculator |
| `/concierge` | AI Car Finder — natural-language → ranked shortlist |
| `/seo?type=…&val=…` | Dynamic SEO landing pages (brand / body / powertrain / running-cost), with FAQ + ItemList JSON-LD |
| `/dashboard` | Admin — Overview, Listings (Cars/Brands/Models/Trims/Years with full CRUD + CSV import/export), Leads, SEO, Branding & Themes, Marketing Campaigns (Google/Meta integration) |
| `/api/ai` | Server route proxying the AI features to Anthropic (optional) |

---

## How it's structured

This app renders the platform's battle-tested implementation as real Next.js
routes:

- **`site/*.html`** — the page markup for each route.
- **`public/css/`** — the design system (`tokens.css`, `app.css`, `market.css`):
  CSS-variable theming, dark/light, components.
- **`public/js/`** — the feature modules (typed-clean vanilla, framework-free):
  `costModel`, `cars`, lead capture, chatbot, AI funnel, VDP AI, SEO engine,
  dashboard + listings CRUD, branding, campaigns, theme, WhatsApp.
- **`lib/loadPage.ts`** *(server)* — reads a page's HTML, splits out styles,
  body and scripts, and rewrites links to clean routes.
- **`components/SitePage.tsx`** *(client)* — injects the page and runs its
  scripts in order, so every interactive feature works natively.
- **`app/*/page.tsx`** — one thin server component per route + per-page SEO
  metadata.

Each internal link triggers a normal navigation, so every route boots cleanly
(no leftover singletons). This keeps **100% of features** — dashboard CRUD,
campaigns, AI, branding — intact and identical to the reference build, on a
modern Next.js 15 + React 19 foundation.

> Migrating a feature to idiomatic React? Each `public/js` module is
> self-contained and reads/writes the DOM + `localStorage` — port them one route
> at a time behind the same markup without touching the rest.

---

## AI features (optional, real or fallback)

The chatbot, AI Car Finder, AI Price Check, AI FAQ and dashboard copy tools call
`window.claude.complete()`, defined by **`public/js/ai-bridge.js`** (loaded in
`app/layout.tsx`), which posts to **`/api/ai`**.

- **No key** → `/api/ai` returns 501 and every AI feature uses its **built-in
  local fallback**. The app works fully out of the box.
- **Real AI** → create `.env.local`:
  ```
  ANTHROPIC_API_KEY=sk-ant-...
  ```
  and restart. The route calls Claude (Haiku) and all AI features go live.

---

## Going to production

- All prices, dealer offers and figures are **illustrative** placeholders.
- Wire the lead forms (`public/js/leads.js`, `aifunnel.js`) to your CRM/API.
- Replace the demo WhatsApp number in `public/js/whatsapp.js`.
- Swap the Google Ads / Meta connect + publish stubs in
  `public/js/campaigns.js` for real OAuth + Marketing API calls.
- Replace `public/assets/logo*.png` and placeholder imagery.
- Point the dashboard's listings store at a database/CMS instead of
  `localStorage` (`public/js/dashboard.js`, `listings.js`).
