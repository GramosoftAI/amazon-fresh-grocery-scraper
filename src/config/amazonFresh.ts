import type { DomainMeta, ResultTypeMeta, SortOptionMeta } from "../types/fresh";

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
    sampleZip: "10001",
    placeholder: "e.g. 10001",
    pattern: /^\d{5}(-\d{4})?$/,
    hint: "5-digit US ZIP code (e.g. 10001 or 10001-1234).",
    error: "Invalid US ZIP code for amazon.com. Enter a 5-digit ZIP code (e.g. 10001 or 10001-1234).",
  },
  {
    domain: "amazon.co.uk",
    country: "United Kingdom",
    code: "UK",
    flag: "🇬🇧",
    currency: "GBP",
    symbol: "£",
    sampleZip: "SW1A 1AA",
    placeholder: "e.g. SW1A 1AA",
    pattern: /^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i,
    hint: "Valid UK postcode (e.g. SW1A 1AA).",
    error: "Invalid UK postcode for amazon.co.uk. Enter a valid UK postcode (e.g. SW1A 1AA).",
  },
  {
    domain: "amazon.co.jp",
    country: "Japan",
    code: "JP",
    flag: "🇯🇵",
    currency: "JPY",
    symbol: "¥",
    sampleZip: "100-0001",
    placeholder: "e.g. 100-0001",
    pattern: /^\d{3}-?\d{4}$/,
    hint: "7-digit Japan postal code (e.g. 100-0001).",
    error: "Invalid Japan postal code for amazon.co.jp. Enter a 7-digit postal code (e.g. 100-0001).",
  },
  {
    domain: "amazon.it",
    country: "Italy",
    code: "IT",
    flag: "🇮🇹",
    currency: "EUR",
    symbol: "€",
    sampleZip: "00100",
    placeholder: "e.g. 00100",
    pattern: /^(?!00000)\d{5}$/,
    hint: "5-digit Italy CAP code (e.g. 00100 or 20121).",
    error: "Invalid Italy postal code for amazon.it. Enter a 5-digit CAP code (e.g. 00100 or 20121).",
  },
  {
    domain: "amazon.es",
    country: "Spain",
    code: "ES",
    flag: "🇪🇸",
    currency: "EUR",
    symbol: "€",
    sampleZip: "28001",
    placeholder: "e.g. 28001",
    pattern: /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/,
    hint: "5-digit Spain postal code (01000–52999, e.g. 28001).",
    error: "Invalid Spain postal code for amazon.es. Enter a 5-digit postal code between 01000 and 52999 (e.g. 28001).",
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

export function getDomainMeta(domain: string): DomainMeta {
  return DOMAINS.find((d) => d.domain === domain) || DOMAINS[0];
}

export function getTypeMeta(type: string): ResultTypeMeta {
  return RESULT_TYPES.find((t) => t.value === type) || RESULT_TYPES[0];
}
