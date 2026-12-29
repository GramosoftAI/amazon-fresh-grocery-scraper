import type { DomainMeta, ResultTypeMeta, SearchPreset, SortOptionMeta } from "../types/fresh";

export const DEFAULT_API_ENDPOINT =
  (import.meta.env.VITE_AMAZON_FRESH_API_URL || "").trim() ||
  "https://gcrawlai.com/gc/api/v1/amazon-fresh";

export const DEV_PROXY_ENDPOINT = "/gc/api/v1/amazon-fresh";
export const MAX_PAGE = 20;

export const DOMAINS: DomainMeta[] = [
  {
    domain: "amazon.com",
    country: "United States",
    code: "US",
    flag: "🇺🇸",
    currency: "USD",
    symbol: "$",
    rate: 1,
    sampleZip: "10001",
    formatLabel: "5-digit ZIP",
    placeholder: "e.g. 10001",
    pattern: /^\d{5}(-\d{4})?$/,
    hint: "5-digit US ZIP code (e.g. 10001 or 10001-1234).",
    error: "Invalid US ZIP code for amazon.com. Enter a 5-digit ZIP code (e.g. 10001 or 10001-1234).",
    deliverySlot: "Today 2–4 PM",
  },
  {
    domain: "amazon.co.uk",
    country: "United Kingdom",
    code: "UK",
    flag: "🇬🇧",
    currency: "GBP",
    symbol: "£",
    rate: 0.79,
    sampleZip: "SW1A 1AA",
    formatLabel: "UK Postcode",
    placeholder: "e.g. SW1A 1AA",
    pattern: /^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i,
    hint: "Valid UK postcode (e.g. SW1A 1AA).",
    error: "Invalid UK postcode for amazon.co.uk. Enter a valid UK postcode (e.g. SW1A 1AA).",
    deliverySlot: "Today 3–5 PM",
  },
  {
    domain: "amazon.co.jp",
    country: "Japan",
    code: "JP",
    flag: "🇯🇵",
    currency: "JPY",
    symbol: "¥",
    rate: 152,
    sampleZip: "100-0001",
    formatLabel: "7-digit Postal",
    placeholder: "e.g. 100-0001",
    pattern: /^\d{3}-?\d{4}$/,
    hint: "7-digit Japan postal code (e.g. 100-0001).",
    error: "Invalid Japan postal code for amazon.co.jp. Enter a 7-digit postal code (e.g. 100-0001).",
    deliverySlot: "Today 4–6 PM",
  },
  {
    domain: "amazon.it",
    country: "Italy",
    code: "IT",
    flag: "🇮🇹",
    currency: "EUR",
    symbol: "€",
    rate: 0.92,
    sampleZip: "00100",
    formatLabel: "5-digit CAP",
    placeholder: "e.g. 00100",
    pattern: /^(?!00000)\d{5}$/,
    hint: "5-digit Italy CAP code (e.g. 00100 or 20121).",
    error: "Invalid Italy postal code for amazon.it. Enter a 5-digit CAP code (e.g. 00100 or 20121).",
    deliverySlot: "Tomorrow 8–10 AM",
  },
  {
    domain: "amazon.es",
    country: "Spain",
    code: "ES",
    flag: "🇪🇸",
    currency: "EUR",
    symbol: "€",
    rate: 0.92,
    sampleZip: "28001",
    formatLabel: "5-digit Postal",
    placeholder: "e.g. 28001",
    pattern: /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/,
    hint: "5-digit Spain postal code between 01000 and 52999 (e.g. 28001).",
    error: "Invalid Spain postal code for amazon.es. Enter a 5-digit postal code between 01000 and 52999 (e.g. 28001).",
    deliverySlot: "Tomorrow 9–11 AM",
  },
];

export const RESULT_TYPES: ResultTypeMeta[] = [
  { value: "all", label: "All", desc: "Products, ads, filters, pagination & spell check." },
  { value: "filtering", label: "Filtering", desc: "Category, brand, dietary, rating & price facets." },
  { value: "pagination", label: "Pagination", desc: "Page navigation metadata (pages 1–20)." },
  { value: "sorting", label: "Sorting", desc: "Apply Amazon Fresh server-side sort order." },
  { value: "spell_check", label: "Spell Check", desc: "Query correction hints & did-you-mean." },
];

export const SORT_OPTIONS: SortOptionMeta[] = [
  { value: "relevanceblender", label: "Featured", desc: "Amazon Fresh relevance ranking" },
  { value: "price-asc-rank", label: "Price: Low to High", desc: "Lowest grocery price first" },
  { value: "price-desc-rank", label: "Price: High to Low", desc: "Highest grocery price first" },
  { value: "review-rank", label: "Avg. Customer Review", desc: "Top-rated items first" },
  { value: "date-desc-rank", label: "Newest Arrivals", desc: "Latest catalog additions" },
  { value: "exact-aware-popularity-rank", label: "Best Sellers", desc: "Most purchased groceries" },
];

export const PRESETS: SearchPreset[] = [
  { query: "milk", type: "all" },
  { query: "organic eggs", type: "all" },
  { query: "fresh vegetables", type: "filtering" },
  { query: "avocados", type: "sorting", sort: "price-asc-rank" },
  { query: "strawberries", type: "pagination", page: 2 },
  { query: "vegatables", type: "spell_check" },
  { query: "sourdough bread", type: "all" },
];

export const SPELL_CORRECTIONS: Record<string, string> = {
  vegatables: "fresh vegetables",
  vegtables: "vegetables",
  malk: "milk",
  avocadoo: "avocados",
  strawberies: "strawberries",
  bannana: "bananas",
  yogart: "greek yogurt",
  chese: "cheddar cheese",
  chickn: "chicken breast",
  brocoli: "broccoli",
};

export function getDomainMeta(domain: string): DomainMeta {
  return DOMAINS.find((d) => d.domain === domain) || DOMAINS[0];
}

export function getTypeMeta(type: string): ResultTypeMeta {
  return RESULT_TYPES.find((t) => t.value === type) || RESULT_TYPES[0];
}

export function getSortMeta(sort: string): SortOptionMeta {
  return SORT_OPTIONS.find((s) => s.value === sort) || SORT_OPTIONS[0];
}
