# amazon-fresh-grocery-scraper

Collect Amazon Fresh product data, from prices to stock status, with the open-source **GcrawlAI** API and save it as clean JSON or CSV for price tracking and market research.

A focused **React + TypeScript + Vite** web app styled with the **GcrawlAI** design system (`Inter`, `#064a91`, `#f9fafb`, clean light-mode UI):

1. **Top Split Section**: headline + description on the left, clean Amazon Fresh hero illustration on the right
2. **Input Fields Section**: Search Query, Domain Name (5 regional stores), Result Type, Delivery Zipcode (live validation), conditional Sort By / Page Number, Reset & Run Extractor
3. **Output Section**: GcrawlAI skeleton loader, Cards / Table / Filters / JSON / Request views, Copy JSON, JSON download, and formula-safe CSV export

---

## API Key Configuration (One-Time Setup)

Open the local gitignored **`.env`** file at the project root (or copy `.env.example` to `.env`), enter your GcrawlAI API key once, and save:

```env
VITE_AMAZON_FRESH_API_URL=/gc/api/v1/amazon-fresh
GCRAWL_API_KEY=gc-your-api-key-here
```

- Every request automatically attaches `X-API-Key` in the HTTP header:
  - In **local dev** (`npm run dev`), `vite.config.ts` reads `GCRAWL_API_KEY` from `.env` and injects the `X-API-Key` header server-side on the `/gc` proxy — keeping your key out of the browser JS bundle.
  - [src/config/apiKey.ts](./src/config/apiKey.ts) centralizes `buildApiRequestHeaders()` for `src/services/amazonFreshApi.ts` (and supports optional `VITE_GCRAWL_API_KEY` only if explicitly needed).
- `.env` is ignored by `.gitignore` so your API key is never committed to GitHub.

> **Production Security Note:** For public multi-user deployments, keep `GCRAWL_API_KEY` strictly on your server / Backend-for-Frontend (BFF) and never expose it in `VITE_*` browser bundles.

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

## License

MIT License — see [LICENSE](./LICENSE).
