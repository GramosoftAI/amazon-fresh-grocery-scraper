# amazon-fresh-grocery-scraper

Collect Amazon Fresh product data, from prices to stock status, with the open-source **GcrawlAI** API and save it as clean JSON or CSV for price tracking and market research.

A standalone, zero-dependency web application based on the **GcrawlAI Amazon Fresh Extractor** (`POST /api/v1/amazon-fresh`) flow and UI.

> **Local Demo Mode:** Out of the box, this app runs fully client-side with realistic sample Amazon Fresh grocery data so you can explore the full extraction flow, regional ZIP validation, result filtering, sorting, pagination, spell-check hints, JSON/CSV exports, and live code snippets without an API key or backend.

---

## Features

- **5 Supported Regional Amazon Fresh Stores**
  - `amazon.com` (US • USD `$`)
  - `amazon.co.uk` (UK • GBP `£`)
  - `amazon.co.jp` (Japan • JPY `¥`)
  - `amazon.it` (Italy • EUR `€`)
  - `amazon.es` (Spain • EUR `€`)
- **Live Delivery ZIP / Postal Code Validation** per store format
- **5 Result Types**: `all`, `filtering`, `pagination` (pages 1–20), `sorting` (6 sort options), `spell_check`
- **5 Interactive Output Views**: **Cards**, **Table**, **Filters**, **JSON** (syntax-highlighted), and **Request** payload
- **Client-Side Search & Badge Filtering**: filter by Organic, Prime, Deals, Sponsored, brand, or category
- **Exports**: Copy JSON, Download JSON, Export CSV (formula-injection safe)
- **Live Code Snippet Generator**: synced `cURL`, `Python`, `JavaScript`, and `Node.js` snippets
- **Light / Dark Theme Toggle**
- **Responsive Design** with zero external CDN dependencies

---

## Project Structure

```text
amazon-fresh-groceries-extractor/
├── index.html   # Standalone app shell with strict CSP
├── styles.css   # Responsive light/dark theme styling
├── app.js       # Validation, demo engine, safe DOM rendering & exports
├── .gitignore
├── LICENSE
└── README.md
```

---

## Run Locally

Open `index.html` directly in a browser, or serve it locally bound to `127.0.0.1`:

```bash
# Python 3
python -m http.server 4173 --bind 127.0.0.1

# or Node.js (serve)
npx serve -l tcp://127.0.0.1:4173 .
```

Then visit `http://127.0.0.1:4173`.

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

- **Strict CSP** (`default-src 'self'; script-src 'self'; style-src 'self'`) with zero inline scripts, inline styles, or external CDNs.
- **Safe DOM Manipulation**: no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, or `eval`.
- **CSV Injection Protection**: cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are safely neutralized.
- **Live API Integration (BFF Pattern)**: to connect to the live `https://gcrawlai.com/gc/api/v1/amazon-fresh` API, proxy requests through a server-side Backend-for-Frontend (BFF) that stores `X-API-Key` securely in server environment variables. Never embed API keys in client-side JavaScript.

---

## Deploy

Because the project is pure static HTML/CSS/JS, you can deploy it directly to **GitHub Pages**, **Vercel**, **Netlify**, or **Cloudflare Pages** with no build step required.

## License

MIT License — see [LICENSE](./LICENSE).
