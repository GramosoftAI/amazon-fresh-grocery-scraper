# amazon-fresh-grocery-scraper

Collect Amazon Fresh product data, from prices to stock status, with the open-source **GcrawlAI** API and save it as clean JSON or CSV for price tracking and market research.

A standalone **React + TypeScript + Vite** web application based on the **GcrawlAI Amazon Fresh Extractor** (`POST /api/v1/amazon-fresh`) flow and UI — featuring **manual API key entry (Live API Mode)** alongside an instant **Local Demo Mode**.

---

## Features

- **Manual API Key Flow (Session Memory Only)**
  - Enter your own GcrawlAI `X-API-Key` manually in the UI with show/hide toggle, masked display (`gc-••••••1234`), and **Clear Key** button
  - Toggle seamlessly between **Live API Mode** and **Demo Mode**
  - Configurable endpoint URL (HTTPS or same-origin proxy path like `/gc/api/v1/amazon-fresh` via built-in Vite dev proxy to avoid CORS in local dev)
  - API keys are kept strictly in React memory — **never** stored in `localStorage`, `sessionStorage`, cookies, or logs
- **5 Supported Regional Amazon Fresh Stores**
  - `amazon.com` (US • USD `$`)
  - `amazon.co.uk` (UK • GBP `£`)
  - `amazon.co.jp` (Japan • JPY `¥`)
  - `amazon.it` (Italy • EUR `€`)
  - `amazon.es` (Spain • EUR `€`)
- **Live Delivery ZIP / Postal Code Validation** per store format
- **5 Result Types**: `all`, `filtering`, `pagination` (pages 1–20), `sorting` (6 sort options), `spell_check`
- **5 Interactive Output Views**: **Cards**, **Table**, **Filters**, **JSON** (syntax-highlighted), and **Request** payload
- **Exports & Snippets**: Copy JSON, Download JSON, Export CSV (formula-injection safe), and live-synced `cURL`, `Python`, `JavaScript`, and `Node.js` snippets
- **Light / Dark Theme Toggle**

---

## Project Structure

```text
amazon-fresh-grocery-scraper/
├── index.html                        # Vite entry HTML (strict CSP)
├── package.json                      # React 19 + TypeScript + Vite scripts
├── tsconfig.json                     # Strict TypeScript config
├── vite.config.ts                    # Dev server (127.0.0.1:5173) + optional /gc proxy
├── .env.example                      # Optional VITE_AMAZON_FRESH_API_URL override
└── src/
    ├── main.tsx                      # React bootstrap
    ├── App.tsx                       # Main extractor UI & state orchestrator
    ├── styles.css                    # Responsive light/dark theme design system
    ├── vite-env.d.ts
    ├── types/fresh.ts                # TypeScript interfaces
    ├── config/amazonFresh.ts         # Stores, ZIP regexes, result types, sort modes
    ├── utils/validation.ts           # Query, ZIP, page, API key & URL validation + masking
    ├── utils/export.ts               # Formula-safe CSV, JSON download & clipboard helpers
    ├── data/mockCatalog.ts           # Demo Mode sample Amazon Fresh catalog
    ├── services/amazonFreshApi.ts    # Live POST /api/v1/amazon-fresh client & normalizer
    └── components/
        ├── ApiKeyPanel.tsx           # Manual API key input, mode switch & endpoint selector
        ├── CustomDropdown.tsx        # Accessible custom dropdown component
        ├── GroceryIcon.tsx           # Inline SVG grocery category icons
        └── JsonViewer.tsx            # Safe JSX syntax-highlighted JSON viewer
```

---

## Getting Started

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser.

### Using Your Own API Key (Live Mode)
1. Paste your GcrawlAI `X-API-Key` into the **API Key & Execution Mode** panel.
2. Click **Apply Key & Use Live**.
3. (Optional, if direct browser requests hit CORS locally) Click **Endpoint → Vite Dev Proxy (`/gc/api/v1/amazon-fresh`)**.
4. Enter a grocery query + valid regional ZIP code and click **Run Live Extractor**.

### Build & Typecheck

```bash
npm run typecheck
npm run build
npm run preview
```

---

## API Schema (`POST /api/v1/amazon-fresh`)

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `query` | `string` | Yes | Grocery search keyword (e.g. `"milk"`) |
| `domain` | `string` | No | Default `"amazon.com"`; one of the 5 supported stores |
| `type` | `string` | No | Default `"all"`; `all`, `filtering`, `pagination`, `sorting`, `spell_check` |
| `delivery_zip` | `string` | Yes | Validated against the selected store's postal format |
| `sort` | `string` | When `type="sorting"` | `relevanceblender`, `price-asc-rank`, `price-desc-rank`, `review-rank`, `date-desc-rank`, `exact-aware-popularity-rank` |
| `page` | `integer` | When `type="pagination"` | Whole number from `1` to `20` |

### Supported ZIP / Postal Code Formats

| Store | Currency | Format | Example |
| --- | --- | --- | --- |
| `amazon.com` | USD (`$`) | 5-digit ZIP | `10001` |
| `amazon.co.uk` | GBP (`£`) | UK Postcode | `SW1A 1AA` |
| `amazon.co.jp` | JPY (`¥`) | 7-digit Postal | `100-0001` |
| `amazon.it` | EUR (`€`) | 5-digit CAP | `00100` |
| `amazon.es` | EUR (`€`) | 5-digit Postal (`01000–52999`) | `28001` |

---

## Security Notes

- **In-memory API key handling:** Never stored in `localStorage`, `sessionStorage`, cookies, or code snippets.
- **Strict CSP** (`default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' https://gcrawlai.com`).
- **Safe rendering:** Pure React JSX auto-escaping — zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.
- **CSV injection protection:** Neutralizes cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r`.
- **Production recommendation:** For public multi-user deployments, route requests through an authenticated Backend-for-Frontend (BFF) so API keys never leave your server.

## License

MIT License — see [LICENSE](./LICENSE).
