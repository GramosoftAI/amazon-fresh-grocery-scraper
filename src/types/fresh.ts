export type AmazonFreshDomain =
  | "amazon.com"
  | "amazon.co.uk"
  | "amazon.co.jp"
  | "amazon.it"
  | "amazon.es";

export type AmazonFreshResultType =
  | "all"
  | "filtering"
  | "pagination"
  | "sorting"
  | "spell_check";

export type AmazonFreshSort =
  | "relevanceblender"
  | "price-asc-rank"
  | "price-desc-rank"
  | "review-rank"
  | "date-desc-rank"
  | "exact-aware-popularity-rank";

export type GroceryIconType = "milk" | "eggs" | "produce" | "berry" | "bread" | "pantry";

export type RunMode = "demo" | "live";

export type OutputView = "cards" | "table" | "filters" | "json" | "request";

export type SnippetLang = "curl" | "python" | "javascript" | "node";

export type FlagFilter = "all" | "organic" | "prime" | "deal" | "sponsored";

export type ClientSort = "position" | "price-asc" | "price-desc" | "rating-desc" | "reviews-desc";

export interface DomainMeta {
  domain: AmazonFreshDomain;
  country: string;
  code: string;
  flag: string;
  currency: string;
  symbol: string;
  rate: number;
  sampleZip: string;
  formatLabel: string;
  placeholder: string;
  pattern: RegExp;
  hint: string;
  error: string;
  deliverySlot: string;
}

export interface ResultTypeMeta {
  value: AmazonFreshResultType;
  label: string;
  desc: string;
}

export interface SortOptionMeta {
  value: AmazonFreshSort;
  label: string;
  desc: string;
}

export interface SearchPreset {
  query: string;
  type: AmazonFreshResultType;
  sort?: AmazonFreshSort;
  page?: number;
}

export interface AmazonFreshRequestPayload {
  query: string;
  domain: AmazonFreshDomain;
  type: AmazonFreshResultType;
  delivery_zip: string;
  sort?: AmazonFreshSort;
  page?: number;
}

export interface FreshProductItem {
  position: number;
  asin: string;
  title: string;
  brand: string;
  category: string;
  price: string;
  extracted_price: number;
  mrp: string;
  extracted_mrp: number;
  discount: string | null;
  unit_price: string;
  currency: string;
  stars: number;
  total_reviews: number;
  is_prime: boolean;
  is_organic_food: boolean;
  is_best_seller: boolean;
  limited_time_deal: boolean;
  climate_pledge_friendly: boolean;
  sponsored: boolean;
  delivery_slot: string;
  stock_status: string;
  url: string;
  image_url?: string;
  icon: GroceryIconType;
}

export interface FreshFacetBucket {
  name?: string;
  label?: string;
  count: number;
}

export interface FreshFiltering {
  categories: FreshFacetBucket[];
  brands: FreshFacetBucket[];
  price_ranges: FreshFacetBucket[];
  dietary: FreshFacetBucket[];
}

export interface FreshPagination {
  current_page: number;
  max_page: number;
  total_pages: number;
  results_per_page: number;
  has_previous: boolean;
  has_next: boolean;
}

export interface FreshSpellCheck {
  has_suggestion: boolean;
  original_query: string;
  suggested_query: string | null;
}

export interface NormalizedFreshResponse {
  status_code: number;
  status: string;
  source: RunMode;
  endpoint: string;
  query: string;
  domain: string;
  type: AmazonFreshResultType;
  delivery_zip: string;
  currency: string;
  scraping_time: string;
  items: FreshProductItem[];
  organic_count: number;
  ad_count: number;
  filtering?: FreshFiltering;
  pagination?: FreshPagination;
  spell_check?: FreshSpellCheck;
  raw: Record<string, unknown>;
}

export interface ToastItem {
  id: number;
  message: string;
  kind: "success" | "error" | "info";
}
