# amazon-fresh-grocery-scraper

Collect Amazon Fresh product data, from prices to stock status, with the open-source **GcrawlAI** API and save it as clean JSON or CSV for price tracking and market research.

A focused **React + TypeScript + Vite** web app styled with the **GcrawlAI** design system (`Inter`, `#064a91`, `#f9fafb`, clean light-mode UI) — **no static mock data, no navbar header**.

---

## Features

- **Manual API Key Flow (Memory Only)**
  - Paste your GcrawlAI `X-API-Key` directly in the workspace (`type="password"`, Show/Hide toggle, masked status pill `gc-••••••1234`, Clear button)
  - Strictly held in React memory — never saved to `localStorage`, `sessionStorage`, cookies, or logs
  - Built-in optional **Vite Dev Proxy** (`/gc/api/v1/amazon-fresh`) for local testing if direct browser requests hit CORS
- **Live Amazon Fresh Extraction (`POST /api/v1/amazon-fresh`)**
  - 5 regional stores (`amazon.com`, `amazon.co.uk`, `amazon.co.jp`, `amazon.it`, `amazon.es`)
  - Domain-specific delivery ZIP/postal code validation
  - 5 result types (`all`, `filtering`, `pagination`, `sorting`, `spell_check`), 6 sort modes, pages `1–20`
  - GcrawlAI skeleton shimmer loading state
- **Output Views & Exports**
  - **Cards** (real product images, ASIN copy, badges, pricing, ratings, Amazon link)
  - **Table**, **Filters** (live API facets), **JSON** (syntax-highlighted raw response), and **Request** (with Copy cURL)
  - Copy JSON, Download JSON, Export CSV (formula-injection safe)

---

## Run Locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Build

```bash
npm run typecheck
npm run build
npm run preview
```

## Security Notes

- Production CSP stays strict (`style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://gcrawlai.com`).
- Development uses a dynamic per-server CSP nonce plugin in `vite.config.ts` so Vite HMR works with zero `'unsafe-inline'`.
- For public multi-user deployments, proxy requests through a server-side Backend-for-Frontend (BFF) so API keys never leave your server.

## License

MIT License — see [LICENSE](./LICENSE).
