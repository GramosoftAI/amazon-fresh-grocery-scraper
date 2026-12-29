# amazon-fresh-grocery-scraper

Collect Amazon Fresh product data — from prices and discounts to ratings, ASINs, and stock status — with the open-source **GcrawlAI** API and export it as clean **JSON** or **CSV** for price tracking, assortment monitoring, and market research.

Built with **React 19**, **TypeScript**, and **Vite**, styled with the **GcrawlAI** design system (`Inter`, `#064a91`, `#f9fafb`).

---

## Features

- **Responsive 3-Section Web UI**
  - **Split Hero Section:** headline and description on the left with hero illustration on the right on desktop; image stacked on top and content below on mobile (`≤ 900px`)
  - **Fresh Parameters Form:** keyword search, regional store selector, result type dropdown, delivery ZIP/postal code input with live format validation and one-click sample filler, plus conditional `Sort By` and `Page Number` fields
  - **Output Workspace:** GcrawlAI shimmer skeleton loader, KPI summary strip, spell-check suggestion banner, results filter bar, pagination, and exports
- **5 Supported Regional Amazon Fresh Stores**
  - `amazon.com` (United States • USD `$`)
  - `amazon.co.uk` (United Kingdom • GBP `£`)
  - `amazon.co.jp` (Japan • JPY `¥`)
  - `amazon.it` (Italy • EUR `€`)
  - `amazon.es` (Spain • EUR `€`)
- **Live Result Filtering & Modern Sort Dropdown** (Cards & Table views)
  - Keyword filter across product `title`, `brand`, `category`, and `asin` with quick clear button
  - Flag filter pills: `All`, `Organic`, `Prime`, `Deals`, `Sponsored`
  - Custom dropdown sorting: `Order: Extracted`, `Price: Low to High`, `Price: High to Low`, `Highest Rated`, `Most Reviewed`
- **Client-Side Pagination (10 Results / Page)**
  - Displays `10` items per page by default across both **Cards** and **Table** views
  - Accurate `Showing X–Y of Z results • Page N of M (10/page)` counter, smart page numbers with ellipsis, `Prev` / `Next` controls, and smooth scroll-to-output
  - Automatically resets to page `1` on new extractions or filter/sort changes
  - Displays an `API Page X` badge when server-side pagination metadata is returned
- **4 Output Views & Exports**
  - **Cards:** product image (with safe fallback), rank, Sponsored tag, brand, title, badges (`Prime`, `Organic`, `Deal`, `Best Seller`, `Climate Pledge`), price/MRP/discount, unit price, star rating & reviews, one-click copyable ASIN, and external Amazon link
  - **Table:** compact spreadsheet-style listing across all extracted attributes
  - **JSON:** syntax-highlighted raw API response rendered safely via JSX (`JsonViewer`)
  - **Request:** live JSON request body with one-click **Copy cURL**
  - **Exports:** **Copy JSON**, **Download JSON**, and **Export CSV** (exports filtered rows with spreadsheet formula-injection neutralization)

---

## Project Structure

```text
amazon-fresh-grocery-scraper/
├── index.html                        # Entry HTML with strict Content Security Policy
├── package.json                      # Scripts & dependencies (React 19, Vite 6, TypeScript 5)
├── tsconfig.json                     # Strict TypeScript compiler configuration
├── vite.config.ts                    # Dev server (127.0.0.1:5173), /gc proxy & dev CSP nonce plugin
├── .env.example                      # Environment variable template (safe to commit)
├── .env                              # Local API key config (gitignored — never committed)
├── .gitignore
├── LICENSE                           # MIT License
├── README.md
└── src/
    ├── main.tsx                      # React application bootstrap
    ├── App.tsx                       # Main 3-section UI, filtering, pagination & export state
    ├── styles.css                    # GcrawlAI light-mode tokens, responsive layout & skeleton CSS
    ├── vite-env.d.ts                 # Typed import.meta.env definitions
    ├── assets/
    │   └── amazon-fresh-hero.png     # Split hero illustration
    ├── components/
    │   ├── CustomDropdown.tsx        # Accessible popover dropdown with descriptions & checkmark
    │   └── JsonViewer.tsx            # XSS-safe JSX syntax-highlighted JSON renderer
    ├── config/
    │   ├── amazonFresh.ts            # Regional stores, ZIP regex rules, result types & sort modes
    │   └── apiKey.ts                 # Centralized API key lookup & X-API-Key header builder
    ├── services/
    │   └── amazonFreshApi.ts         # POST /api/v1/amazon-fresh client & response normalizer
    ├── types/
    │   └── fresh.ts                  # TypeScript interfaces for requests, responses & UI state
    └── utils/
        ├── export.ts                 # Formula-safe CSV builder, file download & clipboard helpers
        └── validation.ts             # Query, ZIP/postal, page, URL & safe-link validation
```

---

## Prerequisites

- **Node.js** `18+` (tested with `v20.20.0`)
- **npm** `9+` (tested with `10.8.2`)
- A **GcrawlAI API Key** (`X-API-Key`)

---

## Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/GramosoftAI/amazon-fresh-grocery-scraper.git
cd amazon-fresh-grocery-scraper
npm install
```

### 2. Configure Your API Key (One-Time Setup)

Copy `.env.example` to `.env` (gitignored so your secret is never committed to GitHub) and add your key once:

```bash
cp .env.example .env
```

```env
VITE_AMAZON_FRESH_API_URL=/gc/api/v1/amazon-fresh
GCRAWL_API_KEY=gc-your-api-key-here
```

How the header is passed automatically:
- In **local development** (`npm run dev`), `vite.config.ts` loads `GCRAWL_API_KEY` from `.env` and attaches the `X-API-Key` HTTP header **server-side** on every `/gc` proxy request — keeping the key out of the browser JS bundle and avoiding CORS errors.
- [src/config/apiKey.ts](./src/config/apiKey.ts) centralizes `buildApiRequestHeaders()` for [src/services/amazonFreshApi.ts](./src/services/amazonFreshApi.ts) (and optionally reads `VITE_GCRAWL_API_KEY` if explicitly configured for direct requests).

### 3. Run Locally

```bash
npm run dev
```

Open `http://127.0.0.1:5173`.

### 4. Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite dev server on `127.0.0.1:5173` with `/gc` proxy and dev CSP nonce plugin |
| `npm run typecheck` | Runs strict TypeScript validation (`tsc --noEmit`) |
| `npm run build` | Typechecks and builds production bundle into `dist/` |
| `npm run preview` | Serves the production build locally on `127.0.0.1:4173` |

---

## API Reference (`POST /api/v1/amazon-fresh`)

Endpoint: `https://gcrawlai.com/gc/api/v1/amazon-fresh`

### Headers

| Header | Value |
| --- | --- |
| `Content-Type` | `application/json` |
| `X-API-Key` | `gc-YOUR_API_KEY` |

### Request Body Schema

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | Yes | — | Grocery search keyword (max 120 chars, URLs rejected) |
| `domain` | `string` | No | `amazon.com` | Supported Amazon Fresh regional domain |
| `type` | `string` | No | `all` | Result type: `all`, `filtering`, `pagination`, `sorting`, or `spell_check` |
| `delivery_zip` | `string` | Yes | — | Delivery ZIP / postal code validated for the selected store |
| `sort` | `string` | When `type="sorting"` | `relevanceblender` | Server-side sort order |
| `page` | `integer` | When `type="pagination"` | `1` | Whole number between `1` and `20` |

### Supported Regional Stores & ZIP Formats

| Domain | Country | Currency | Postal Format | Example |
| --- | --- | --- | --- | --- |
| `amazon.com` | United States | USD (`$`) | 5-digit ZIP (optional `+4`) | `10001` |
| `amazon.co.uk` | United Kingdom | GBP (`£`) | UK Postcode | `SW1A 1AA` |
| `amazon.co.jp` | Japan | JPY (`¥`) | 7-digit Postal | `100-0001` |
| `amazon.it` | Italy | EUR (`€`) | 5-digit CAP | `00100` |
| `amazon.es` | Spain | EUR (`€`) | 5-digit Postal (`01000–52999`) | `28001` |

### Result Types (`type`)

| Value | Description |
| --- | --- |
| `all` | Returns grocery listings, sponsored ads, filters, pagination, and spell check |
| `filtering` | Emphasizes category, brand, dietary, rating, and price facets |
| `pagination` | Enables server-side `page` parameter (`1`–`20`) |
| `sorting` | Enables server-side `sort` parameter |
| `spell_check` | Returns query correction suggestions (`did you mean`) |

### Server-Side Sort Options (`sort`)

| Value | Label |
| --- | --- |
| `relevanceblender` | Featured (default) |
| `price-asc-rank` | Price: Low to High |
| `price-desc-rank` | Price: High to Low |
| `review-rank` | Avg. Customer Review |
| `date-desc-rank` | Newest Arrivals |
| `exact-aware-popularity-rank` | Best Sellers |

### Example `cURL`

```bash
curl -X POST "https://gcrawlai.com/gc/api/v1/amazon-fresh" \
  -H "X-API-Key: gc-YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query":"milk","domain":"amazon.com","type":"all","delivery_zip":"10001"}'
```

### Example Response

```json
{
  "status_code": 200,
  "status": "success",
  "domain": "amazon.com",
  "query": "milk",
  "type": "all",
  "delivery_zip": "10001",
  "organic_results": [
    {
      "asin": "B07N1X2Y3Z",
      "title": "365 by Whole Foods Market, Organic Whole Milk, 64 Fl Oz",
      "price": "$4.49",
      "mrp": "$4.99",
      "stars": 4.6,
      "total_reviews": 8240,
      "is_prime": true,
      "url": "https://www.amazon.com/dp/B07N1X2Y3Z"
    }
  ]
}
```

---

## Security Notes

- **Secret Protection:** `.env` is ignored by `.gitignore`. Never commit real API keys into source files (such as `src/config/apiKey.ts`).
- **Content Security Policy (CSP):**
  - Production (`dist/index.html`) enforces strict `style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://gcrawlai.com; object-src 'none';` with zero `'unsafe-inline'`.
  - Development (`npm run dev`) uses a dev-only Vite plugin generating a random per-server nonce (`crypto.randomBytes(16).toString("base64")`) so Vite HMR styles work without relaxing production CSP.
- **XSS Prevention:** Uses pure React JSX auto-escaping — zero `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, or `eval`.
- **Safe Links & Exports:** Validates external URLs (`https:` / `http:` only) with `rel="noopener noreferrer"` and `referrerPolicy="no-referrer"`, and neutralizes CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Production Architecture:** For public multi-user deployments, deploy `dist/` behind a server-side proxy or Backend-for-Frontend (BFF) that reads `GCRAWL_API_KEY` from server environment secrets and attaches `X-API-Key` server-side.

---

## Deployment

1. Run `npm run build` to generate the static bundle in `dist/`.
2. Host `dist/` on Vercel, Netlify, Cloudflare Pages, Nginx, or any static host.
3. Configure a server-side rewrite/proxy route for `/gc/api/v1/amazon-fresh` pointing to `https://gcrawlai.com/gc/api/v1/amazon-fresh` that injects the `X-API-Key` header from your host's secret environment variables.

---

## License

MIT License — see [LICENSE](./LICENSE).
