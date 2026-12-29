import { MAX_PAGE, getDomainMeta } from "../config/amazonFresh";
import type {
  AmazonFreshRequestPayload,
  FreshFiltering,
  FreshPagination,
  FreshProductItem,
  FreshSpellCheck,
  GroceryIconType,
  NormalizedFreshResponse,
} from "../types/fresh";
import { validateEndpointUrl } from "../utils/validation";

/**
 * Live Amazon Fresh Extractor API client.
 *
 * TODO(security): For production multi-user deployments, route requests through
 * a server-side Backend-for-Frontend (BFF) that attaches X-API-Key from server
 * secrets so end-users do not pass API keys directly from the browser.
 * In this standalone developer tool, the manually entered API key is kept ONLY
 * in React memory (never persisted to localStorage/sessionStorage or logged).
 */

function parseNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const cleaned = String(value ?? "").replace(/[^0-9.-]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function inferIcon(text: string): GroceryIconType {
  const hay = text.toLowerCase();
  if (/milk|yogurt|cheese|butter|cream|dairy/.test(hay)) return "milk";
  if (/\beggs?\b/.test(hay)) return "eggs";
  if (/bread|bakery|bun|bagel|sourdough|toast/.test(hay)) return "bread";
  if (/berry|berries|strawberry|blueberry|apple|tomato|fruit/.test(hay)) return "berry";
  if (/avocado|spinach|broccoli|carrot|vegetable|lettuce|salad|produce/.test(hay)) return "produce";
  return "pantry";
}

function asArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

function normalizeItem(
  row: Record<string, unknown>,
  index: number,
  domain: string,
  sponsoredDefault: boolean
): FreshProductItem {
  const dMeta = getDomainMeta(domain);
  const title = String(row.title ?? row.name ?? "Untitled Grocery Item");
  const priceStr = String(row.price_string ?? row.price ?? "");
  const mrpStr = String(row.mrp ?? row.original_price ?? "");
  const extractedPrice = parseNumber(row.extracted_price ?? row.price, 0);
  const extractedMrp = parseNumber(row.extracted_mrp ?? row.mrp ?? row.original_price, 0);
  const discount =
    row.discount
      ? String(row.discount)
      : extractedMrp > extractedPrice && extractedPrice > 0
        ? `${Math.round(((extractedMrp - extractedPrice) / extractedMrp) * 100)}% off`
        : null;

  const rawImage = Array.isArray(row.image)
    ? String(row.image[0] ?? "")
    : typeof row.image === "string"
      ? row.image
      : typeof row.thumbnail === "string"
        ? row.thumbnail
        : "";

  const stars = parseNumber(row.stars ?? row.rating, 0);
  const reviews = Math.round(parseNumber(row.total_reviews ?? row.reviews_count ?? row.reviews, 0));

  return {
    position: Number(row.position ?? row.absolute_position ?? index + 1) || index + 1,
    asin: String(row.asin ?? row.id ?? "—"),
    title,
    brand: String(row.brand ?? row.manufacturer ?? "Amazon Fresh"),
    category: String(row.category ?? "Groceries"),
    price: priceStr || (extractedPrice > 0 ? `${dMeta.symbol}${extractedPrice.toFixed(2)}` : "—"),
    extracted_price: extractedPrice,
    mrp: mrpStr || (extractedMrp > 0 ? `${dMeta.symbol}${extractedMrp.toFixed(2)}` : ""),
    extracted_mrp: extractedMrp,
    discount,
    unit_price: String(row.unit_price ?? row.price_per_unit ?? ""),
    currency: String(row.currency ?? dMeta.currency),
    stars,
    total_reviews: reviews,
    is_prime: Boolean(row.is_prime ?? row.has_prime),
    is_organic_food: Boolean(row.is_organic_food ?? /organic/i.test(title)),
    is_best_seller: Boolean(row.is_best_seller),
    limited_time_deal: Boolean(row.limited_time_deal),
    climate_pledge_friendly: Boolean(row.climate_pledge_friendly),
    sponsored: Boolean(row.sponsored ?? sponsoredDefault),
    delivery_slot: String(row.delivery_slot ?? row.delivery ?? dMeta.deliverySlot),
    stock_status: String(row.stock_status ?? row.availability ?? "In Stock"),
    url: String(row.url ?? row.link ?? row.optimized_url ?? `https://www.${dMeta.domain}/dp/${String(row.asin ?? "")}`),
    image_url: rawImage || undefined,
    icon: inferIcon(title),
  };
}

function deriveFiltering(raw: Record<string, unknown>, items: FreshProductItem[]): FreshFiltering | undefined {
  const src = (raw.filtering ?? raw.filters) as Record<string, unknown> | undefined;
  if (!src && items.length === 0) return undefined;

  const catMap: Record<string, number> = {};
  const brandMap: Record<string, number> = {};
  items.forEach((item) => {
    catMap[item.category] = (catMap[item.category] || 0) + 1;
    brandMap[item.brand] = (brandMap[item.brand] || 0) + 1;
  });

  if (src && (Array.isArray(src.categories) || Array.isArray(src.brands))) {
    return {
      categories: asArray(src.categories).map((c) => ({
        name: String(c.name ?? c.label ?? "Category"),
        count: parseNumber(c.count, 0),
      })),
      brands: asArray(src.brands).map((b) => ({
        name: String(b.name ?? b.label ?? "Brand"),
        count: parseNumber(b.count, 0),
      })),
      price_ranges: asArray(src.price_ranges).map((p) => ({
        label: String(p.label ?? p.name ?? "Range"),
        count: parseNumber(p.count, 0),
      })),
      dietary: asArray(src.dietary).map((d) => ({
        label: String(d.label ?? d.name ?? "Option"),
        count: parseNumber(d.count, 0),
      })),
    };
  }

  return {
    categories: Object.entries(catMap).map(([name, count]) => ({ name, count })),
    brands: Object.entries(brandMap).map(([name, count]) => ({ name, count })),
    price_ranges: [],
    dietary: [
      { label: "Organic", count: items.filter((r) => r.is_organic_food).length },
      { label: "Climate Pledge Friendly", count: items.filter((r) => r.climate_pledge_friendly).length },
      { label: "Limited Time Deal", count: items.filter((r) => r.limited_time_deal).length },
    ],
  };
}

function normalizePagination(raw: Record<string, unknown>, payload: AmazonFreshRequestPayload, count: number): FreshPagination | undefined {
  const src = raw.pagination as Record<string, unknown> | undefined;
  if (!src && payload.type !== "pagination") return undefined;
  const current = parseNumber(src?.current_page ?? payload.page ?? 1, 1);
  const total = parseNumber(src?.total_pages ?? MAX_PAGE, MAX_PAGE);
  return {
    current_page: current,
    max_page: parseNumber(src?.max_page ?? MAX_PAGE, MAX_PAGE),
    total_pages: total,
    results_per_page: parseNumber(src?.results_per_page ?? count, count),
    has_previous: Boolean(src?.has_previous ?? current > 1),
    has_next: Boolean(src?.has_next ?? current < total),
  };
}

function normalizeSpellCheck(raw: Record<string, unknown>, query: string): FreshSpellCheck | undefined {
  const src = raw.spell_check as Record<string, unknown> | undefined;
  if (!src) return undefined;
  const suggested = src.suggested_query ?? src.suggestion ?? src.corrected_query ?? null;
  return {
    has_suggestion: Boolean(src.has_suggestion ?? suggested),
    original_query: String(src.original_query ?? query),
    suggested_query: suggested ? String(suggested) : null,
  };
}

export async function runLiveAmazonFreshExtraction(params: {
  endpoint: string;
  apiKey: string;
  payload: AmazonFreshRequestPayload;
  signal?: AbortSignal;
}): Promise<NormalizedFreshResponse> {
  const endpointCheck = validateEndpointUrl(params.endpoint);
  if (!endpointCheck.valid) {
    throw new Error(endpointCheck.message || "Invalid API endpoint URL.");
  }

  const startedAt = performance.now();
  const res = await fetch(params.endpoint.trim(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": params.apiKey.trim(),
    },
    body: JSON.stringify(params.payload),
    signal: params.signal,
    cache: "no-store",
  });

  const elapsedSec = `${((performance.now() - startedAt) / 1000).toFixed(2)}s`;
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error("Authentication failed (HTTP " + res.status + "). Check your X-API-Key and try again.");
    }
    if (res.status === 429) {
      throw new Error("Rate limit exceeded (HTTP 429). Please wait a moment and retry.");
    }
    const serverMsg =
      typeof body.detail === "string"
        ? body.detail
        : typeof body.message === "string"
          ? body.message
          : typeof body.error === "string"
            ? body.error
            : `Request failed with HTTP ${res.status}.`;
    throw new Error(serverMsg);
  }

  const dataNode =
    body.data && typeof body.data === "object" && !Array.isArray(body.data)
      ? (body.data as Record<string, unknown>)
      : body;

  const organicRaw = asArray(dataNode.organic_results);
  const adsRaw = asArray(dataNode.product_ads);
  const fallbackRaw =
    organicRaw.length === 0 && adsRaw.length === 0
      ? asArray(dataNode.results ?? dataNode.products)
      : [];

  const organicItems = organicRaw.map((row, idx) =>
    normalizeItem(row, idx, params.payload.domain, false)
  );
  const adItems = adsRaw.map((row, idx) =>
    normalizeItem(row, organicItems.length + idx, params.payload.domain, true)
  );
  const fallbackItems = fallbackRaw.map((row, idx) =>
    normalizeItem(row, idx, params.payload.domain, false)
  );

  const items = organicItems.length || adItems.length ? [...organicItems, ...adItems] : fallbackItems;
  const dMeta = getDomainMeta(params.payload.domain);

  return {
    status_code: Number(body.status_code ?? res.status) || res.status,
    status: String(body.status ?? "success"),
    source: "live",
    endpoint: params.endpoint.trim(),
    query: String(dataNode.query ?? params.payload.query),
    domain: String(dataNode.domain ?? params.payload.domain),
    type: params.payload.type,
    delivery_zip: String(dataNode.delivery_zip ?? params.payload.delivery_zip),
    currency: String(dataNode.currency ?? dMeta.currency),
    scraping_time: String(dataNode.scraping_time ?? elapsedSec),
    items,
    organic_count: items.filter((r) => !r.sponsored).length,
    ad_count: items.filter((r) => r.sponsored).length,
    filtering: deriveFiltering(dataNode, items),
    pagination: normalizePagination(dataNode, params.payload, items.length),
    spell_check: normalizeSpellCheck(dataNode, params.payload.query),
    raw: body,
  };
}
