import { MAX_PAGE, SORT_OPTIONS, SPELL_CORRECTIONS, getDomainMeta } from "../config/amazonFresh";
import type {
  AmazonFreshRequestPayload,
  DomainMeta,
  FreshFiltering,
  FreshProductItem,
  GroceryIconType,
  NormalizedFreshResponse,
} from "../types/fresh";

interface CatalogEntry {
  asin: string;
  brand: string;
  category: string;
  title: string;
  priceUsd: number;
  mrpUsd: number;
  unit: string;
  stars: number;
  reviews: number;
  prime: boolean;
  organic: boolean;
  sponsored: boolean;
  bestSeller: boolean;
  deal: boolean;
  climate: boolean;
  icon: GroceryIconType;
  tags: string[];
}

const CATALOG: CatalogEntry[] = [
  { asin: "B07N1X2Y3Z", brand: "365 by Whole Foods Market", category: "Dairy & Eggs", title: "Organic Whole Milk, Grade A, 64 Fl Oz", priceUsd: 4.49, mrpUsd: 4.99, unit: "$0.07/fl oz", stars: 4.6, reviews: 8240, prime: true, organic: true, sponsored: false, bestSeller: true, deal: false, climate: true, icon: "milk", tags: ["milk", "dairy", "whole", "organic", "beverage"] },
  { asin: "B074H55T9P", brand: "Organic Valley", category: "Dairy & Eggs", title: "Organic Pasture-Raised Whole Milk, Half Gallon", priceUsd: 5.99, mrpUsd: 6.49, unit: "$0.09/fl oz", stars: 4.8, reviews: 5130, prime: true, organic: true, sponsored: true, bestSeller: false, deal: true, climate: true, icon: "milk", tags: ["milk", "dairy", "pasture", "organic"] },
  { asin: "B00H4D3M2Q", brand: "Amazon Fresh", category: "Dairy & Eggs", title: "Unsweetened Almond Milk, 64 Fl Oz Carton", priceUsd: 2.79, mrpUsd: 3.19, unit: "$0.04/fl oz", stars: 4.5, reviews: 11290, prime: true, organic: false, sponsored: false, bestSeller: true, deal: true, climate: false, icon: "milk", tags: ["milk", "almond", "vegan", "dairy"] },
  { asin: "B08B9Q7R4K", brand: "Fairlife", category: "Dairy & Eggs", title: "Ultra-Filtered Lactose-Free 2% Milk, 52 Fl Oz", priceUsd: 4.89, mrpUsd: 5.29, unit: "$0.09/fl oz", stars: 4.8, reviews: 14680, prime: true, organic: false, sponsored: false, bestSeller: true, deal: false, climate: false, icon: "milk", tags: ["milk", "lactose", "protein", "dairy"] },
  { asin: "B07Q3J8L1M", brand: "Vital Farms", category: "Dairy & Eggs", title: "Pasture-Raised Large Brown Eggs, 12 Count", priceUsd: 6.79, mrpUsd: 7.49, unit: "$0.57/count", stars: 4.8, reviews: 9820, prime: true, organic: true, sponsored: false, bestSeller: true, deal: true, climate: true, icon: "eggs", tags: ["eggs", "organic", "dairy", "breakfast", "protein"] },
  { asin: "B074H68N2X", brand: "365 by Whole Foods Market", category: "Dairy & Eggs", title: "Organic Large Brown Eggs, Grade A, 12 Count", priceUsd: 4.99, mrpUsd: 5.49, unit: "$0.42/count", stars: 4.6, reviews: 6410, prime: true, organic: true, sponsored: true, bestSeller: false, deal: false, climate: true, icon: "eggs", tags: ["eggs", "organic", "dairy"] },
  { asin: "B07K2L8P5W", brand: "Chobani", category: "Dairy & Eggs", title: "Plain Non-Fat Greek Yogurt, 32 Oz Tub", priceUsd: 5.49, mrpUsd: 6.29, unit: "$0.17/oz", stars: 4.7, reviews: 7340, prime: true, organic: false, sponsored: false, bestSeller: true, deal: true, climate: false, icon: "milk", tags: ["yogurt", "greek", "dairy", "protein", "breakfast"] },
  { asin: "B089N2V1R8", brand: "Fresh Produce", category: "Fresh Produce", title: "Organic Hass Avocados, Bag of 4", priceUsd: 4.29, mrpUsd: 4.99, unit: "$1.07/each", stars: 4.4, reviews: 4190, prime: true, organic: true, sponsored: false, bestSeller: true, deal: true, climate: false, icon: "produce", tags: ["avocados", "avocado", "vegetables", "fresh", "organic", "produce", "fruits"] },
  { asin: "B07W5X9P2C", brand: "Driscoll's", category: "Fresh Produce", title: "Organic Fresh Strawberries, 16 Oz Clamshell", priceUsd: 4.79, mrpUsd: 5.99, unit: "$0.30/oz", stars: 4.5, reviews: 6850, prime: true, organic: true, sponsored: true, bestSeller: true, deal: true, climate: false, icon: "berry", tags: ["strawberries", "berries", "fruits", "fresh", "organic", "produce"] },
  { asin: "B07N8V3K6Z", brand: "Fresh Produce", category: "Fresh Produce", title: "Organic Baby Spinach, Clamshell, 16 Oz", priceUsd: 4.49, mrpUsd: 4.99, unit: "$0.28/oz", stars: 4.5, reviews: 5920, prime: true, organic: true, sponsored: false, bestSeller: false, deal: false, climate: true, icon: "produce", tags: ["vegetables", "spinach", "greens", "salad", "fresh", "organic", "produce"] },
  { asin: "B07P4K2R9Y", brand: "Earthbound Farm", category: "Fresh Produce", title: "Organic Broccoli Florets, Ready-to-Cook, 12 Oz", priceUsd: 3.49, mrpUsd: 3.99, unit: "$0.29/oz", stars: 4.4, reviews: 3180, prime: true, organic: true, sponsored: false, bestSeller: false, deal: true, climate: true, icon: "produce", tags: ["vegetables", "broccoli", "fresh", "organic", "produce"] },
  { asin: "B07T6M1X8B", brand: "Fresh Produce", category: "Fresh Produce", title: "Crisp Organic Honeycrisp Apples, 2 lb Bag", priceUsd: 5.99, mrpUsd: 6.99, unit: "$3.00/lb", stars: 4.6, reviews: 4820, prime: true, organic: true, sponsored: false, bestSeller: true, deal: true, climate: false, icon: "berry", tags: ["apples", "fruits", "fresh", "organic", "produce"] },
  { asin: "B07M3Q5W7J", brand: "Fresh Produce", category: "Fresh Produce", title: "Heirloom Cherry Tomatoes, Sweet Mix, 10 Oz", priceUsd: 3.79, mrpUsd: 4.29, unit: "$0.38/oz", stars: 4.5, reviews: 2890, prime: true, organic: false, sponsored: false, bestSeller: false, deal: false, climate: false, icon: "berry", tags: ["tomatoes", "vegetables", "salad", "fresh", "produce"] },
  { asin: "B07S1N4K9L", brand: "Amazon Fresh", category: "Bakery & Bread", title: "Artisan Sliced Sourdough Bread Loaf, 24 Oz", priceUsd: 3.99, mrpUsd: 4.49, unit: "$0.17/oz", stars: 4.6, reviews: 3940, prime: true, organic: false, sponsored: false, bestSeller: true, deal: false, climate: false, icon: "bread", tags: ["bread", "sourdough", "bakery", "breakfast"] },
  { asin: "B082D4K7V2", brand: "Dave's Killer Bread", category: "Bakery & Bread", title: "Organic 21 Whole Grains and Seeds Bread, 27 Oz", priceUsd: 6.29, mrpUsd: 6.99, unit: "$0.23/oz", stars: 4.8, reviews: 15210, prime: true, organic: true, sponsored: true, bestSeller: true, deal: true, climate: true, icon: "bread", tags: ["bread", "whole grain", "organic", "bakery", "breakfast"] },
  { asin: "B07C9M6R1N", brand: "Amazon Fresh", category: "Meat & Seafood", title: "Boneless Skinless Chicken Breast, Air-Chilled, 1.5 lb", priceUsd: 7.49, mrpUsd: 8.49, unit: "$4.99/lb", stars: 4.5, reviews: 5420, prime: true, organic: false, sponsored: false, bestSeller: true, deal: true, climate: false, icon: "pantry", tags: ["chicken", "meat", "protein", "fresh"] },
  { asin: "B07V2X8K3D", brand: "365 by Whole Foods Market", category: "Pantry Staples", title: "Extra Virgin Olive Oil, Cold-Pressed, 16.9 Fl Oz", priceUsd: 9.49, mrpUsd: 10.99, unit: "$0.56/fl oz", stars: 4.7, reviews: 6180, prime: true, organic: true, sponsored: false, bestSeller: false, deal: true, climate: true, icon: "pantry", tags: ["olive oil", "pantry", "cooking", "organic"] },
  { asin: "B07Z4J9L2R", brand: "Kerrygold", category: "Dairy & Eggs", title: "Pure Irish Unsalted Butter, Grass-Fed, 8 Oz", priceUsd: 4.69, mrpUsd: 5.19, unit: "$0.59/oz", stars: 4.9, reviews: 18420, prime: true, organic: false, sponsored: false, bestSeller: true, deal: false, climate: false, icon: "milk", tags: ["butter", "dairy", "baking", "milk"] },
  { asin: "B081F7P3W9", brand: "Fresh Produce", category: "Fresh Produce", title: "Organic Carrots, Peeled Baby Cut, 16 Oz Bag", priceUsd: 2.29, mrpUsd: 2.69, unit: "$0.14/oz", stars: 4.6, reviews: 4510, prime: true, organic: true, sponsored: false, bestSeller: false, deal: true, climate: false, icon: "produce", tags: ["vegetables", "carrots", "fresh", "organic", "produce"] },
  { asin: "B07Y8K2M5N", brand: "Fresh Produce", category: "Fresh Produce", title: "Fresh Bananas, Organic Bunch (~2 lb)", priceUsd: 1.49, mrpUsd: 1.79, unit: "$0.75/lb", stars: 4.5, reviews: 12130, prime: true, organic: true, sponsored: false, bestSeller: true, deal: false, climate: false, icon: "produce", tags: ["bananas", "fruits", "fresh", "organic", "breakfast"] },
];

function formatMoney(usd: number, meta: DomainMeta): string {
  const converted = usd * meta.rate;
  return meta.currency === "JPY"
    ? `${meta.symbol}${Math.round(converted).toLocaleString("en-US")}`
    : `${meta.symbol}${converted.toFixed(2)}`;
}

function numericMoney(usd: number, meta: DomainMeta): number {
  const converted = usd * meta.rate;
  return meta.currency === "JPY" ? Math.round(converted) : Number(converted.toFixed(2));
}

export function buildSimulatedResponse(
  payload: AmazonFreshRequestPayload,
  endpoint: string
): NormalizedFreshResponse {
  const dMeta = getDomainMeta(payload.domain);
  const rawQuery = payload.query.toLowerCase();
  const corrected = SPELL_CORRECTIONS[rawQuery] || null;
  const matchQuery = (corrected || rawQuery).toLowerCase();
  const queryWords = matchQuery.split(/\s+/).filter(Boolean);

  const scored = CATALOG.map((item) => {
    const hay = `${item.title} ${item.brand} ${item.category} ${item.tags.join(" ")}`.toLowerCase();
    let score = 0;
    queryWords.forEach((w) => {
      if (hay.includes(w)) score += 10;
    });
    if (item.title.toLowerCase().includes(matchQuery)) score += 15;
    return { item, score };
  });

  const matched = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  const rest = scored.filter((s) => s.score === 0);
  let combined = [...matched, ...rest].map((s) => s.item);

  const pageNum = payload.page ? Number(payload.page) : 1;
  const pageOffset = ((pageNum - 1) * 4) % combined.length;
  if (pageNum > 1) {
    combined = [...combined.slice(pageOffset), ...combined.slice(0, pageOffset)];
  }

  const effectiveSort = payload.sort || "relevanceblender";
  if (effectiveSort === "price-asc-rank") {
    combined = [...combined].sort((a, b) => a.priceUsd - b.priceUsd);
  } else if (effectiveSort === "price-desc-rank") {
    combined = [...combined].sort((a, b) => b.priceUsd - a.priceUsd);
  } else if (effectiveSort === "review-rank") {
    combined = [...combined].sort((a, b) => b.stars - a.stars || b.reviews - a.reviews);
  } else if (effectiveSort === "exact-aware-popularity-rank") {
    combined = [...combined].sort((a, b) => b.reviews - a.reviews);
  } else if (effectiveSort === "date-desc-rank") {
    combined = [...combined].reverse();
  }

  const items: FreshProductItem[] = combined.slice(0, 12).map((item, idx) => {
    const discountPct =
      item.mrpUsd > item.priceUsd ? Math.round(((item.mrpUsd - item.priceUsd) / item.mrpUsd) * 100) : 0;

    return {
      position: idx + 1,
      asin: item.asin,
      title: `${item.brand}, ${item.title}${pageNum > 1 ? ` (Page ${pageNum} Listing)` : ""}`,
      brand: item.brand,
      category: item.category,
      price: formatMoney(item.priceUsd, dMeta),
      extracted_price: numericMoney(item.priceUsd, dMeta),
      mrp: formatMoney(item.mrpUsd, dMeta),
      extracted_mrp: numericMoney(item.mrpUsd, dMeta),
      discount: discountPct > 0 ? `${discountPct}% off` : null,
      unit_price: item.unit,
      currency: dMeta.currency,
      stars: item.stars,
      total_reviews: item.reviews,
      is_prime: item.prime,
      is_organic_food: item.organic,
      is_best_seller: item.bestSeller,
      limited_time_deal: item.deal,
      climate_pledge_friendly: item.climate,
      sponsored: item.sponsored,
      delivery_slot: dMeta.deliverySlot,
      stock_status: pageNum > 1 ? "In Stock" : "In Stock — Fresh",
      url: `https://www.${dMeta.domain}/dp/${item.asin}`,
      icon: item.icon,
    };
  });

  const catMap: Record<string, number> = {};
  const brandMap: Record<string, number> = {};
  items.forEach((r) => {
    catMap[r.category] = (catMap[r.category] || 0) + 1;
    brandMap[r.brand] = (brandMap[r.brand] || 0) + 1;
  });

  const loThreshold = dMeta.currency === "JPY" ? 500 : 4;
  const hiThreshold = dMeta.currency === "JPY" ? 900 : 6;

  const filtering: FreshFiltering = {
    categories: Object.entries(catMap).map(([name, count]) => ({ name, count })),
    brands: Object.entries(brandMap).map(([name, count]) => ({ name, count })),
    price_ranges: [
      { label: `Under ${dMeta.symbol}${loThreshold}`, count: items.filter((r) => r.extracted_price < loThreshold).length },
      { label: `${dMeta.symbol}${loThreshold} – ${hiThreshold}`, count: items.filter((r) => r.extracted_price >= loThreshold && r.extracted_price <= hiThreshold).length },
      { label: `Over ${dMeta.symbol}${hiThreshold}`, count: items.filter((r) => r.extracted_price > hiThreshold).length },
    ],
    dietary: [
      { label: "Organic", count: items.filter((r) => r.is_organic_food).length },
      { label: "Climate Pledge Friendly", count: items.filter((r) => r.climate_pledge_friendly).length },
      { label: "Limited Time Deal", count: items.filter((r) => r.limited_time_deal).length },
    ],
  };

  const elapsedSec = ((420 + Math.floor(Math.random() * 480)) / 1000).toFixed(2) + "s";
  const organicRows = items.filter((r) => !r.sponsored).map(({ icon: _icon, ...restItem }) => restItem);
  const adRows = items.filter((r) => r.sponsored).map(({ icon: _icon, ...restItem }) => restItem);

  const raw: Record<string, unknown> = {
    status_code: 200,
    status: "success",
    simulation: true,
    endpoint: "/api/v1/amazon-fresh",
    query: payload.query,
    domain: payload.domain,
    type: payload.type,
    delivery_zip: payload.delivery_zip,
    currency: dMeta.currency,
    scraping_time: elapsedSec,
  };

  if (payload.type === "sorting") {
    raw.sort = effectiveSort;
    raw.sorting_options = SORT_OPTIONS.map((s) => ({
      value: s.value,
      label: s.label,
      selected: s.value === effectiveSort,
    }));
  }

  const includeFiltering = payload.type === "all" || payload.type === "filtering";
  const includePagination = payload.type === "all" || payload.type === "pagination";
  const includeSpellCheck = payload.type === "all" || payload.type === "spell_check";

  const pagination = {
    current_page: pageNum,
    max_page: MAX_PAGE,
    total_pages: 12,
    results_per_page: items.length,
    has_previous: pageNum > 1,
    has_next: pageNum < 12,
  };

  const spellCheck = corrected
    ? { has_suggestion: true, original_query: payload.query, suggested_query: corrected }
    : { has_suggestion: false, original_query: payload.query, suggested_query: null };

  if (includeFiltering) raw.filtering = filtering;
  if (includePagination) raw.pagination = pagination;
  if (includeSpellCheck) raw.spell_check = spellCheck;

  raw.organic_results = organicRows;
  raw.product_ads = adRows;

  return {
    status_code: 200,
    status: "success",
    source: "demo",
    endpoint,
    query: payload.query,
    domain: payload.domain,
    type: payload.type,
    delivery_zip: payload.delivery_zip,
    currency: dMeta.currency,
    scraping_time: elapsedSec,
    items,
    organic_count: organicRows.length,
    ad_count: adRows.length,
    filtering: includeFiltering ? filtering : undefined,
    pagination: includePagination ? pagination : undefined,
    spell_check: includeSpellCheck ? spellCheck : undefined,
    raw,
  };
}
