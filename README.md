# amazon-fresh-grocery-scraper

Collect Amazon Fresh product data, from prices to stock status, with the open-source **GcrawlAI** API and save it as clean JSON or CSV for price tracking and market research.

A focused **React + TypeScript + Vite** web app styled with the **GcrawlAI** design system (`Inter`, `#064a91`, `#f9fafb`, clean light-mode UI):

1. **Top Split Section**: headline + description on the left, clean Amazon Fresh hero illustration on the right
2. **Input Fields Section**: Search Query, Domain Name (5 regional stores), Result Type, Delivery Zipcode (live validation), conditional Sort By / Page Number, Reset & Run Extractor
3. **Output Section**: GcrawlAI skeleton loader, Cards / Table / Filters / JSON / Request views, Copy JSON, JSON download, and formula-safe CSV export

---

## Configuration

Copy `.env.example` to `.env` and configure your endpoint and API key (never commit `.env`):

```env
VITE_AMAZON_FRESH_API_URL=/gc/api/v1/amazon-fresh
VITE_GCRAWL_API_KEY=your_api_key_here
```

> **Production Security Note:** For public multi-user deployments, omit `VITE_GCRAWL_API_KEY` from the browser bundle and proxy `/gc/api/v1/amazon-fresh` through an authenticated server-side Backend-for-Frontend (BFF) that attaches `X-API-Key` from server secrets.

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
