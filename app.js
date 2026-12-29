"use strict";

/**
 * GcrawlAI — Amazon Fresh Groceries Extractor (Standalone Interactive View)
 *
 * Security notes:
 * - Zero innerHTML/outerHTML/insertAdjacentHTML/document.write usage. All DOM nodes
 *   are created via createElement / createElementNS and populated via textContent.
 * - Strict allow-lists for domain, type, and sort values.
 * - Domain-specific ZIP/postal regex validation matching src/utils/sharedAutoRobots.ts.
 * - CSV export neutralizes spreadsheet formula injection.
 * - TODO(security): For live production extraction, route POST /api/v1/amazon-fresh
 *   requests through a server-side Backend-for-Frontend (BFF) that stores X-API-Key
 *   in server secrets. Never embed API keys in client-side JavaScript.
 */

(function () {
  const API_URL = "https://gcrawlai.com/gc/api/v1/amazon-fresh";
  const MAX_PAGE = 20;

  const DOMAINS = [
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

  const RESULT_TYPES = [
    { value: "all", label: "All", desc: "Products, ads, filters, pagination & spell check." },
    { value: "filtering", label: "Filtering", desc: "Category, brand, dietary, rating & price facets." },
    { value: "pagination", label: "Pagination", desc: "Page navigation metadata (pages 1–20)." },
    { value: "sorting", label: "Sorting", desc: "Apply Amazon Fresh server-side sort order." },
    { value: "spell_check", label: "Spell Check", desc: "Query correction hints & did-you-mean." },
  ];

  const SORT_OPTIONS = [
    { value: "relevanceblender", label: "Featured", desc: "Amazon Fresh relevance ranking" },
    { value: "price-asc-rank", label: "Price: Low to High", desc: "Lowest grocery price first" },
    { value: "price-desc-rank", label: "Price: High to Low", desc: "Highest grocery price first" },
    { value: "review-rank", label: "Avg. Customer Review", desc: "Top-rated items first" },
    { value: "date-desc-rank", label: "Newest Arrivals", desc: "Latest catalog additions" },
    { value: "exact-aware-popularity-rank", label: "Best Sellers", desc: "Most purchased groceries" },
  ];

  const PRESETS = [
    { query: "milk", type: "all" },
    { query: "organic eggs", type: "all" },
    { query: "fresh vegetables", type: "filtering" },
    { query: "avocados", type: "sorting", sort: "price-asc-rank" },
    { query: "strawberries", type: "pagination", page: 2 },
    { query: "vegatables", type: "spell_check" },
    { query: "sourdough bread", type: "all" },
  ];

  const SPELL_CORRECTIONS = {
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

  const CATALOG = [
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

  const state = {
    query: "milk",
    domain: "amazon.com",
    type: "all",
    delivery_zip: "10001",
    sort: "relevanceblender",
    page: 1,
    activeView: "cards",
    activeLang: "curl",
    lastResponse: null,
    clientFilterText: "",
    clientFlag: "all",
    clientSort: "position",
    clientCategory: "",
    clientBrand: "",
    isRunning: false,
  };

  const els = {
    themeToggle: document.getElementById("themeToggle"),
    themeIconSun: document.getElementById("themeIconSun"),
    themeIconMoon: document.getElementById("themeIconMoon"),
    presetChips: document.getElementById("presetChips"),
    form: document.getElementById("extractorForm"),
    queryInput: document.getElementById("queryInput"),
    clearQueryBtn: document.getElementById("clearQueryBtn"),
    queryError: document.getElementById("queryError"),
    domainDropdown: document.getElementById("domainDropdown"),
    domainTrigger: document.getElementById("domainTrigger"),
    domainTriggerValue: document.getElementById("domainTriggerValue"),
    domainMenu: document.getElementById("domainMenu"),
    domainHint: document.getElementById("domainHint"),
    typeDropdown: document.getElementById("typeDropdown"),
    typeTrigger: document.getElementById("typeTrigger"),
    typeTriggerValue: document.getElementById("typeTriggerValue"),
    typeMenu: document.getElementById("typeMenu"),
    typeHint: document.getElementById("typeHint"),
    zipInput: document.getElementById("zipInput"),
    clearZipBtn: document.getElementById("clearZipBtn"),
    sampleZipBtn: document.getElementById("sampleZipBtn"),
    zipError: document.getElementById("zipError"),
    zipHint: document.getElementById("zipHint"),
    conditionalRow: document.getElementById("conditionalRow"),
    sortFieldWrap: document.getElementById("sortFieldWrap"),
    sortDropdown: document.getElementById("sortDropdown"),
    sortTrigger: document.getElementById("sortTrigger"),
    sortTriggerValue: document.getElementById("sortTriggerValue"),
    sortMenu: document.getElementById("sortMenu"),
    pageFieldWrap: document.getElementById("pageFieldWrap"),
    pageInput: document.getElementById("pageInput"),
    clearPageBtn: document.getElementById("clearPageBtn"),
    pageError: document.getElementById("pageError"),
    inlinePayloadPreview: document.getElementById("inlinePayloadPreview"),
    resetBtn: document.getElementById("resetBtn"),
    runBtn: document.getElementById("runBtn"),
    runSpinner: document.getElementById("runSpinner"),
    runIcon: document.getElementById("runIcon"),
    runBtnLabel: document.getElementById("runBtnLabel"),
    statusBadge: document.getElementById("statusBadge"),
    kpiStrip: document.getElementById("kpiStrip"),
    spellCheckBanner: document.getElementById("spellCheckBanner"),
    resultsFilterBar: document.getElementById("resultsFilterBar"),
    resultSearchInput: document.getElementById("resultSearchInput"),
    clientSortSelect: document.getElementById("clientSortSelect"),
    viewCards: document.getElementById("viewCards"),
    viewTable: document.getElementById("viewTable"),
    viewFilters: document.getElementById("viewFilters"),
    viewJson: document.getElementById("viewJson"),
    viewRequest: document.getElementById("viewRequest"),
    productGrid: document.getElementById("productGrid"),
    productTableBody: document.getElementById("productTableBody"),
    facetsContainer: document.getElementById("facetsContainer"),
    jsonOutput: document.getElementById("jsonOutput"),
    jsonSizeBadge: document.getElementById("jsonSizeBadge"),
    requestOutput: document.getElementById("requestOutput"),
    emptyState: document.getElementById("emptyState"),
    clearResultFiltersBtn: document.getElementById("clearResultFiltersBtn"),
    paginationBar: document.getElementById("paginationBar"),
    copyJsonBtn: document.getElementById("copyJsonBtn"),
    downloadJsonBtn: document.getElementById("downloadJsonBtn"),
    downloadCsvBtn: document.getElementById("downloadCsvBtn"),
    zipMatrixBody: document.getElementById("zipMatrixBody"),
    snippetFilename: document.getElementById("snippetFilename"),
    snippetOutput: document.getElementById("snippetOutput"),
    copySnippetBtn: document.getElementById("copySnippetBtn"),
    toastContainer: document.getElementById("toastContainer"),
  };

  function getDomainMeta(domainValue) {
    return DOMAINS.find((d) => d.domain === domainValue) || DOMAINS[0];
  }

  function getTypeMeta(typeValue) {
    return RESULT_TYPES.find((t) => t.value === typeValue) || RESULT_TYPES[0];
  }

  function getSortMeta(sortValue) {
    return SORT_OPTIONS.find((s) => s.value === sortValue) || SORT_OPTIONS[0];
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function showToast(message, kind) {
    const toast = el("div", "toast " + (kind || "info"), message);
    els.toastContainer.appendChild(toast);
    window.setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3200);
  }

  function formatMoney(usd, meta) {
    const converted = usd * meta.rate;
    if (meta.currency === "JPY") {
      return meta.symbol + Math.round(converted).toLocaleString("en-US");
    }
    return meta.symbol + converted.toFixed(2);
  }

  function numericMoney(usd, meta) {
    const converted = usd * meta.rate;
    return meta.currency === "JPY" ? Math.round(converted) : Number(converted.toFixed(2));
  }

  function createGrocerySvg(iconType) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("width", "60");
    svg.setAttribute("height", "60");
    svg.setAttribute("aria-hidden", "true");

    function shape(tag, attrs) {
      const n = document.createElementNS(svgNS, tag);
      Object.keys(attrs).forEach(function (k) {
        n.setAttribute(k, String(attrs[k]));
      });
      svg.appendChild(n);
    }

    shape("circle", { cx: 32, cy: 32, r: 28, fill: iconType === "produce" ? "#dcfce7" : iconType === "berry" ? "#ffe4e6" : iconType === "bread" ? "#fef3c7" : "#dbeafe" });

    if (iconType === "milk") {
      shape("path", { d: "M22 22h20l-2 29a2 2 0 0 1-2 1.8H26a2 2 0 0 1-2-1.8L22 22Z", fill: "#ffffff", stroke: "#064a91", "stroke-width": 2.4 });
      shape("path", { d: "M22 22l5-8h10l5 8", fill: "#bfdbfe", stroke: "#064a91", "stroke-width": 2.4, "stroke-linejoin": "round" });
      shape("rect", { x: 25, y: 31, width: 14, height: 10, rx: 2, fill: "#10b981", opacity: "0.85" });
    } else if (iconType === "eggs") {
      shape("ellipse", { cx: 24, cy: 36, rx: 9, ry: 12, fill: "#fed7aa", stroke: "#b45309", "stroke-width": 2.2 });
      shape("ellipse", { cx: 39, cy: 32, rx: 9, ry: 12, fill: "#ffedd5", stroke: "#b45309", "stroke-width": 2.2 });
      shape("ellipse", { cx: 32, cy: 40, rx: 8.5, ry: 11, fill: "#ffffff", stroke: "#d97706", "stroke-width": 2.2 });
    } else if (iconType === "produce") {
      shape("path", { d: "M32 48c12 0 18-10 16-24-14-2-24 4-24 16 0 5 3 8 8 8Z", fill: "#10b981", stroke: "#047857", "stroke-width": 2.2 });
      shape("path", { d: "M21 43c6-6 12-12 22-17", fill: "none", stroke: "#dcfce7", "stroke-width": 2.4, "stroke-linecap": "round" });
      shape("circle", { cx: 22, cy: 25, r: 6, fill: "#34d399", stroke: "#047857", "stroke-width": 2 });
    } else if (iconType === "berry") {
      shape("path", { d: "M32 50c-10-4-16-14-14-22 2-6 8-8 14-6 6-2 12 0 14 6 2 8-4 18-14 22Z", fill: "#f43f5e", stroke: "#be123c", "stroke-width": 2.2 });
      shape("path", { d: "M24 22c3-4 6-5 8-6 2 1 5 2 8 6-4 0-6 1-8 3-2-2-4-3-8-3Z", fill: "#10b981", stroke: "#047857", "stroke-width": 1.8 });
      shape("circle", { cx: 27, cy: 33, r: 1.5, fill: "#ffe4e6" });
      shape("circle", { cx: 36, cy: 34, r: 1.5, fill: "#ffe4e6" });
      shape("circle", { cx: 32, cy: 40, r: 1.5, fill: "#ffe4e6" });
    } else if (iconType === "bread") {
      shape("path", { d: "M17 31a10 10 0 0 1 10-10h10a10 10 0 0 1 10 10v3a4 4 0 0 1-2 3.5V46a3 3 0 0 1-3 3H22a3 3 0 0 1-3-3v-8.5a4 4 0 0 1-2-3.5v-3Z", fill: "#f59e0b", stroke: "#92400e", "stroke-width": 2.2 });
      shape("path", { d: "M24 29c3-3 6-3 8 0M34 29c3-3 5-3 7 0", fill: "none", stroke: "#fef3c7", "stroke-width": 2.4, "stroke-linecap": "round" });
    } else {
      shape("rect", { x: 20, y: 18, width: 24, height: 32, rx: 4, fill: "#ffffff", stroke: "#064a91", "stroke-width": 2.2 });
      shape("rect", { x: 24, y: 27, width: 16, height: 12, rx: 2, fill: "#93c5fd" });
      shape("rect", { x: 26, y: 13, width: 12, height: 5, rx: 2, fill: "#064a91" });
    }

    return svg;
  }

  function validateQuery(raw) {
    const val = String(raw || "").trim();
    if (!val) return { valid: false, message: "Search query is required (e.g. milk, fresh vegetables)." };
    if (/^(https?:\/\/|www\.)/i.test(val) || val.includes("://")) {
      return { valid: false, message: "URLs are not allowed. Enter a grocery keyword instead." };
    }
    if (val.length > 120) return { valid: false, message: "Query must be 120 characters or fewer." };
    return { valid: true, value: val };
  }

  function validateZip(raw, domainValue) {
    const meta = getDomainMeta(domainValue);
    const val = String(raw || "").trim();
    if (!val) return { valid: false, message: "Delivery Zipcode is required for " + meta.domain + "." };
    if (/^(https?:\/\/|www\.)/i.test(val) || val.includes("://")) {
      return { valid: false, message: "URLs are not allowed in the Delivery Zipcode field." };
    }
    if (!meta.pattern.test(val)) return { valid: false, message: meta.error };
    return { valid: true, value: val };
  }

  function validatePage(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { valid: false, message: "Page number is required (1 to " + MAX_PAGE + ")." };
    if (!/^\d+$/.test(str)) return { valid: false, message: "Page number must be a whole number between 1 and " + MAX_PAGE + "." };
    const num = Number(str);
    if (num < 1 || num > MAX_PAGE) return { valid: false, message: "Page number must be between 1 and " + MAX_PAGE + "." };
    return { valid: true, value: num };
  }

  function buildPayload() {
    const payload = {
      query: state.query.trim(),
      domain: state.domain,
      type: state.type,
      delivery_zip: state.delivery_zip.trim(),
    };
    if (state.type === "sorting") {
      payload.sort = state.sort;
    }
    if (state.type === "pagination") {
      payload.page = Number(state.page) || 1;
    }
    return payload;
  }

  function syncValidationUI(showErrors) {
    const qRes = validateQuery(state.query);
    const zRes = validateZip(state.delivery_zip, state.domain);
    const pRes = state.type === "pagination" ? validatePage(state.page) : { valid: true };

    const showQ = showErrors && !qRes.valid;
    els.queryInput.classList.toggle("invalid", showQ);
    els.queryError.textContent = showQ ? qRes.message : "";
    els.queryError.classList.toggle("hidden", !showQ);

    const showZ = (showErrors || state.delivery_zip.trim().length > 0) && !zRes.valid;
    els.zipInput.classList.toggle("invalid", showZ);
    els.zipError.textContent = showZ ? zRes.message : "";
    els.zipError.classList.toggle("hidden", !showZ);

    const showP = state.type === "pagination" && !pRes.valid;
    els.pageInput.classList.toggle("invalid", showP);
    els.pageError.textContent = showP ? pRes.message : "";
    els.pageError.classList.toggle("hidden", !showP);

    return qRes.valid && zRes.valid && pRes.valid;
  }

  function renderSyntaxJson(container, value) {
    container.replaceChildren();
    const text = JSON.stringify(value, null, 2);
    const tokenRegex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?)/g;
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(el("span", "tok-punct", text.slice(lastIndex, match.index)));
      }
      if (match[1] !== undefined) {
        if (match[2]) {
          container.appendChild(el("span", "tok-key", match[1]));
          container.appendChild(el("span", "tok-punct", match[2]));
        } else {
          container.appendChild(el("span", "tok-str", match[1]));
        }
      } else if (match[3] !== undefined) {
        container.appendChild(el("span", "tok-bool", match[3]));
      } else if (match[4] !== undefined) {
        container.appendChild(el("span", "tok-null", match[4]));
      } else if (match[5] !== undefined) {
        container.appendChild(el("span", "tok-num", match[5]));
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      container.appendChild(el("span", "tok-punct", text.slice(lastIndex)));
    }
  }

  function updatePayloadAndSnippets() {
    const payload = buildPayload();
    els.inlinePayloadPreview.textContent = JSON.stringify(payload);
    renderSyntaxJson(els.requestOutput, payload);

    const payloadPretty = JSON.stringify(payload, null, 2);
    const payloadCompact = JSON.stringify(payload);
    const lang = state.activeLang;

    let code = "";
    let filename = "amazon_fresh.sh";

    if (lang === "curl") {
      filename = "amazon_fresh.sh";
      code = [
        'curl -X POST "' + API_URL + '" \\',
        '  -H "X-API-Key: gc-YOUR_API_KEY" \\',
        '  -H "Content-Type: application/json" \\',
        "  -d '" + payloadCompact.replace(/'/g, "'\\''") + "'",
      ].join("\n");
    } else if (lang === "python") {
      filename = "amazon_fresh.py";
      code = [
        "import os",
        "import requests",
        "",
        'API_KEY = os.environ["GCRAWL_API_KEY"]',
        'url = "' + API_URL + '"',
        "payload = " + payloadPretty.replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\bnull\b/g, "None"),
        "",
        "res = requests.post(",
        "    url,",
        '    headers={"X-API-Key": API_KEY, "Content-Type": "application/json"},',
        "    json=payload,",
        "    timeout=30,",
        ")",
        "res.raise_for_status()",
        "print(res.json())",
      ].join("\n");
    } else if (lang === "javascript") {
      filename = "amazon_fresh.js";
      code = [
        "// Call via your backend proxy / BFF so API keys never reach the browser.",
        'const response = await fetch("/api/amazon-fresh-proxy", {',
        '  method: "POST",',
        '  headers: { "Content-Type": "application/json" },',
        "  body: JSON.stringify(" + payloadPretty + "),",
        "});",
        "",
        "if (!response.ok) {",
        '  throw new Error("Extraction failed: " + response.status);',
        "}",
        "",
        "const data = await response.json();",
        "console.log(data.organic_results);",
      ].join("\n");
    } else {
      filename = "amazon_fresh.mjs";
      code = [
        "const apiKey = process.env.GCRAWL_API_KEY;",
        "if (!apiKey) throw new Error('Missing GCRAWL_API_KEY');",
        "",
        'const res = await fetch("' + API_URL + '", {',
        '  method: "POST",',
        "  headers: {",
        '    "X-API-Key": apiKey,',
        '    "Content-Type": "application/json",',
        "  },",
        "  body: JSON.stringify(" + payloadPretty + "),",
        "});",
        "",
        "const data = await res.json();",
        "console.log(data);",
      ].join("\n");
    }

    els.snippetFilename.textContent = filename;
    els.snippetOutput.textContent = code;
  }

  function renderDropdowns() {
    const dMeta = getDomainMeta(state.domain);
    els.domainTriggerValue.replaceChildren(
      el("span", "opt-flag", dMeta.flag),
      el("span", "mono", dMeta.domain),
      el("span", "code-tag", dMeta.code)
    );
    els.domainHint.textContent = dMeta.country + " store • Currency " + dMeta.currency + " (" + dMeta.symbol + ")";
    els.zipInput.placeholder = dMeta.placeholder;
    els.zipHint.textContent = dMeta.hint;

    els.domainMenu.replaceChildren();
    DOMAINS.forEach(function (item) {
      const btn = el("button", "dropdown-option" + (item.domain === state.domain ? " selected" : ""));
      btn.type = "button";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(item.domain === state.domain));

      const left = el("div", "opt-main");
      left.appendChild(el("span", "opt-flag", item.flag));
      const textWrap = el("div");
      textWrap.appendChild(el("span", "opt-title mono", item.domain));
      textWrap.appendChild(el("span", "opt-sub", item.country + " • " + item.currency));
      left.appendChild(textWrap);
      btn.appendChild(left);

      if (item.domain === state.domain) btn.appendChild(el("span", "opt-check", "✓"));
      btn.addEventListener("click", function () {
        state.domain = item.domain;
        state.delivery_zip = item.sampleZip;
        els.zipInput.value = item.sampleZip;
        closeAllDropdowns();
        renderDropdowns();
        syncValidationUI(false);
        updatePayloadAndSnippets();
        runExtraction(true);
      });
      els.domainMenu.appendChild(btn);
    });

    const tMeta = getTypeMeta(state.type);
    els.typeTriggerValue.replaceChildren(el("span", "", tMeta.label));
    els.typeHint.textContent = tMeta.desc;

    els.typeMenu.replaceChildren();
    RESULT_TYPES.forEach(function (item) {
      const btn = el("button", "dropdown-option" + (item.value === state.type ? " selected" : ""));
      btn.type = "button";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(item.value === state.type));

      const left = el("div", "opt-main");
      const textWrap = el("div");
      textWrap.appendChild(el("span", "opt-title", item.label));
      textWrap.appendChild(el("span", "opt-sub", item.desc));
      left.appendChild(textWrap);
      btn.appendChild(left);

      if (item.value === state.type) btn.appendChild(el("span", "opt-check", "✓"));
      btn.addEventListener("click", function () {
        state.type = item.value;
        if (state.type === "pagination" && !String(state.page).trim()) {
          state.page = 1;
          els.pageInput.value = "1";
        }
        closeAllDropdowns();
        renderDropdowns();
        syncConditionalRow();
        syncValidationUI(false);
        updatePayloadAndSnippets();
      });
      els.typeMenu.appendChild(btn);
    });

    const sMeta = getSortMeta(state.sort);
    els.sortTriggerValue.replaceChildren(el("span", "", sMeta.label));

    els.sortMenu.replaceChildren();
    SORT_OPTIONS.forEach(function (item) {
      const btn = el("button", "dropdown-option" + (item.value === state.sort ? " selected" : ""));
      btn.type = "button";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(item.value === state.sort));

      const left = el("div", "opt-main");
      const textWrap = el("div");
      textWrap.appendChild(el("span", "opt-title", item.label));
      textWrap.appendChild(el("span", "opt-sub", item.desc));
      left.appendChild(textWrap);
      btn.appendChild(left);

      if (item.value === state.sort) btn.appendChild(el("span", "opt-check", "✓"));
      btn.addEventListener("click", function () {
        state.sort = item.value;
        closeAllDropdowns();
        renderDropdowns();
        updatePayloadAndSnippets();
      });
      els.sortMenu.appendChild(btn);
    });
  }

  function syncConditionalRow() {
    const showSort = state.type === "sorting";
    const showPage = state.type === "pagination";
    els.conditionalRow.classList.toggle("hidden", !showSort && !showPage);
    els.sortFieldWrap.classList.toggle("hidden", !showSort);
    els.pageFieldWrap.classList.toggle("hidden", !showPage);
  }

  function closeAllDropdowns() {
    [
      [els.domainDropdown, els.domainMenu, els.domainTrigger],
      [els.typeDropdown, els.typeMenu, els.typeTrigger],
      [els.sortDropdown, els.sortMenu, els.sortTrigger],
    ].forEach(function (triple) {
      triple[0].classList.remove("open");
      triple[1].classList.add("hidden");
      triple[2].setAttribute("aria-expanded", "false");
    });
  }

  function setupDropdownToggle(wrapper, trigger, menu) {
    trigger.addEventListener("click", function () {
      const isOpen = wrapper.classList.contains("open");
      closeAllDropdowns();
      if (!isOpen) {
        wrapper.classList.add("open");
        menu.classList.remove("hidden");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  }

  function buildSimulatedResponse(payload) {
    const dMeta = getDomainMeta(payload.domain);
    const rawQuery = payload.query.toLowerCase();
    const corrected = SPELL_CORRECTIONS[rawQuery] || null;
    const matchQuery = (corrected || rawQuery).toLowerCase();
    const queryWords = matchQuery.split(/\s+/).filter(Boolean);

    const scored = CATALOG.map(function (item, idx) {
      const hay = (item.title + " " + item.brand + " " + item.category + " " + item.tags.join(" ")).toLowerCase();
      let score = 0;
      queryWords.forEach(function (w) {
        if (hay.indexOf(w) !== -1) score += 10;
      });
      if (item.title.toLowerCase().indexOf(matchQuery) !== -1) score += 15;
      return { item: item, score: score, idx: idx };
    });

    const matched = scored.filter(function (s) { return s.score > 0; }).sort(function (a, b) { return b.score - a.score; });
    const rest = scored.filter(function (s) { return s.score === 0; });
    let combined = matched.concat(rest).map(function (s) { return s.item; });

    const pageNum = payload.page ? Number(payload.page) : 1;
    const pageOffset = ((pageNum - 1) * 4) % combined.length;
    if (pageNum > 1) {
      combined = combined.slice(pageOffset).concat(combined.slice(0, pageOffset));
    }

    const effectiveSort = payload.sort || "relevanceblender";
    if (effectiveSort === "price-asc-rank") {
      combined = combined.slice().sort(function (a, b) { return a.priceUsd - b.priceUsd; });
    } else if (effectiveSort === "price-desc-rank") {
      combined = combined.slice().sort(function (a, b) { return b.priceUsd - a.priceUsd; });
    } else if (effectiveSort === "review-rank") {
      combined = combined.slice().sort(function (a, b) { return b.stars - a.stars || b.reviews - a.reviews; });
    } else if (effectiveSort === "exact-aware-popularity-rank") {
      combined = combined.slice().sort(function (a, b) { return b.reviews - a.reviews; });
    } else if (effectiveSort === "date-desc-rank") {
      combined = combined.slice().reverse();
    }

    const selectedSlice = combined.slice(0, 12);

    const results = selectedSlice.map(function (item, idx) {
      const priceValue = numericMoney(item.priceUsd, dMeta);
      const mrpValue = numericMoney(item.mrpUsd, dMeta);
      const discountPct = item.mrpUsd > item.priceUsd ? Math.round(((item.mrpUsd - item.priceUsd) / item.mrpUsd) * 100) : 0;
      const pageBump = pageNum > 1 ? "P" + pageNum + "-" : "";

      return {
        position: idx + 1,
        asin: item.asin,
        title: item.brand + ", " + item.title + (pageNum > 1 ? " (Page " + pageNum + " Listing)" : ""),
        brand: item.brand,
        category: item.category,
        price: formatMoney(item.priceUsd, dMeta),
        extracted_price: priceValue,
        mrp: formatMoney(item.mrpUsd, dMeta),
        extracted_mrp: mrpValue,
        discount: discountPct > 0 ? discountPct + "% off" : null,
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
        stock_status: pageBump ? "In Stock" : "In Stock — Fresh",
        url: "https://www." + dMeta.domain + "/dp/" + item.asin,
        _icon: item.icon,
      };
    });

    const catMap = {};
    const brandMap = {};
    results.forEach(function (r) {
      catMap[r.category] = (catMap[r.category] || 0) + 1;
      brandMap[r.brand] = (brandMap[r.brand] || 0) + 1;
    });

    const filters = {
      categories: Object.keys(catMap).map(function (k) { return { name: k, count: catMap[k] }; }),
      brands: Object.keys(brandMap).map(function (k) { return { name: k, count: brandMap[k] }; }),
      price_ranges: [
        { label: "Under " + dMeta.symbol + (dMeta.currency === "JPY" ? "500" : "4.00"), count: results.filter(function (r) { return r.extracted_price < (dMeta.currency === "JPY" ? 500 : 4); }).length },
        { label: dMeta.symbol + (dMeta.currency === "JPY" ? "500 – 900" : "4.00 – 6.00"), count: results.filter(function (r) { const lo = dMeta.currency === "JPY" ? 500 : 4; const hi = dMeta.currency === "JPY" ? 900 : 6; return r.extracted_price >= lo && r.extracted_price <= hi; }).length },
        { label: "Over " + dMeta.symbol + (dMeta.currency === "JPY" ? "900" : "6.00"), count: results.filter(function (r) { return r.extracted_price > (dMeta.currency === "JPY" ? 900 : 6); }).length },
      ],
      dietary: [
        { label: "Organic", count: results.filter(function (r) { return r.is_organic_food; }).length },
        { label: "Climate Pledge Friendly", count: results.filter(function (r) { return r.climate_pledge_friendly; }).length },
        { label: "Limited Time Deal", count: results.filter(function (r) { return r.limited_time_deal; }).length },
      ],
    };

    const elapsedMs = 420 + Math.floor(Math.random() * 480);

    const response = {
      status_code: 200,
      status: "success",
      simulation: true,
      endpoint: "/api/v1/amazon-fresh",
      query: payload.query,
      domain: payload.domain,
      type: payload.type,
      delivery_zip: payload.delivery_zip,
      currency: dMeta.currency,
      scraping_time: (elapsedMs / 1000).toFixed(2) + "s",
    };

    if (payload.type === "sorting") {
      response.sort = effectiveSort;
      response.sorting_options = SORT_OPTIONS.map(function (s) {
        return { value: s.value, label: s.label, selected: s.value === effectiveSort };
      });
    }

    if (payload.type === "all" || payload.type === "filtering") {
      response.filtering = filters;
    }

    if (payload.type === "all" || payload.type === "pagination") {
      response.pagination = {
        current_page: pageNum,
        max_page: MAX_PAGE,
        total_pages: 12,
        results_per_page: results.length,
        has_previous: pageNum > 1,
        has_next: pageNum < 12,
      };
    }

    if (payload.type === "all" || payload.type === "spell_check") {
      response.spell_check = corrected
        ? { has_suggestion: true, original_query: payload.query, suggested_query: corrected }
        : { has_suggestion: false, original_query: payload.query, suggested_query: null };
    }

    response.organic_results = results.filter(function (r) { return !r.sponsored; }).map(stripInternal);
    response.product_ads = results.filter(function (r) { return r.sponsored; }).map(stripInternal);
    response._allItems = results;

    return response;
  }

  function stripInternal(item) {
    const copy = {};
    Object.keys(item).forEach(function (k) {
      if (k !== "_icon") copy[k] = item[k];
    });
    return copy;
  }

  function getSerializableResponse(res) {
    const clean = {};
    Object.keys(res).forEach(function (k) {
      if (k !== "_allItems") clean[k] = res[k];
    });
    return clean;
  }

  function getFilteredItems() {
    if (!state.lastResponse) return [];
    let items = state.lastResponse._allItems.slice();

    const q = state.clientFilterText.trim().toLowerCase();
    if (q) {
      items = items.filter(function (r) {
        return (
          r.title.toLowerCase().indexOf(q) !== -1 ||
          r.brand.toLowerCase().indexOf(q) !== -1 ||
          r.category.toLowerCase().indexOf(q) !== -1 ||
          r.asin.toLowerCase().indexOf(q) !== -1
        );
      });
    }

    if (state.clientCategory) {
      items = items.filter(function (r) { return r.category === state.clientCategory; });
    }
    if (state.clientBrand) {
      items = items.filter(function (r) { return r.brand === state.clientBrand; });
    }

    if (state.clientFlag === "organic") items = items.filter(function (r) { return r.is_organic_food; });
    else if (state.clientFlag === "prime") items = items.filter(function (r) { return r.is_prime; });
    else if (state.clientFlag === "deal") items = items.filter(function (r) { return r.limited_time_deal; });
    else if (state.clientFlag === "sponsored") items = items.filter(function (r) { return r.sponsored; });

    if (state.clientSort === "price-asc") {
      items.sort(function (a, b) { return a.extracted_price - b.extracted_price; });
    } else if (state.clientSort === "price-desc") {
      items.sort(function (a, b) { return b.extracted_price - a.extracted_price; });
    } else if (state.clientSort === "rating-desc") {
      items.sort(function (a, b) { return b.stars - a.stars || b.total_reviews - a.total_reviews; });
    } else if (state.clientSort === "reviews-desc") {
      items.sort(function (a, b) { return b.total_reviews - a.total_reviews; });
    }

    return items;
  }

  function renderKpis(res) {
    const items = res._allItems;
    const organicCount = res.organic_results.length;
    const adCount = res.product_ads.length;
    const avgStars = items.length
      ? (items.reduce(function (acc, r) { return acc + r.stars; }, 0) / items.length).toFixed(2)
      : "—";

    const kpis = [
      { label: "Results", value: String(items.length) },
      { label: "Organic / Ads", value: organicCount + " / " + adCount },
      { label: "Avg. Rating", value: "★ " + avgStars },
      { label: "Domain", value: res.domain },
      { label: "Delivery ZIP", value: res.delivery_zip },
      { label: "Timing", value: res.scraping_time },
    ];

    els.kpiStrip.replaceChildren();
    kpis.forEach(function (k) {
      const box = el("div", "kpi-item");
      box.appendChild(el("span", "kpi-label", k.label));
      box.appendChild(el("span", "kpi-value", k.value));
      els.kpiStrip.appendChild(box);
    });
  }

  function renderSpellCheck(res) {
    if (res.spell_check && res.spell_check.has_suggestion) {
      els.spellCheckBanner.replaceChildren();
      const msg = el("div");
      msg.appendChild(el("span", "", "Spell Check suggestion for "));
      msg.appendChild(el("strong", "mono", '"' + res.spell_check.original_query + '"'));
      msg.appendChild(el("span", "", " — Did you mean "));
      msg.appendChild(el("strong", "", '"' + res.spell_check.suggested_query + '"'));
      msg.appendChild(el("span", "", "?"));
      els.spellCheckBanner.appendChild(msg);

      const fixBtn = el("button", "spell-btn", 'Search "' + res.spell_check.suggested_query + '"');
      fixBtn.type = "button";
      fixBtn.addEventListener("click", function () {
        state.query = res.spell_check.suggested_query;
        els.queryInput.value = state.query;
        updatePayloadAndSnippets();
        runExtraction(false);
      });
      els.spellCheckBanner.appendChild(fixBtn);
      els.spellCheckBanner.classList.remove("hidden");
    } else {
      els.spellCheckBanner.classList.add("hidden");
    }
  }

  function renderProductCards(items) {
    els.productGrid.replaceChildren();
    items.forEach(function (item) {
      const card = el("article", "product-card");

      const thumb = el("div", "product-thumb");
      thumb.appendChild(el("span", "product-pos", "#" + item.position));
      if (item.sponsored) thumb.appendChild(el("span", "product-ad-tag", "Sponsored"));
      thumb.appendChild(createGrocerySvg(item._icon));
      card.appendChild(thumb);

      const content = el("div", "product-content");
      content.appendChild(el("span", "product-brand", item.brand));
      content.appendChild(el("h3", "product-title", item.title));

      const badges = el("div", "badge-row");
      if (item.is_prime) badges.appendChild(el("span", "tiny-badge b-prime", "Prime Fresh"));
      if (item.is_organic_food) badges.appendChild(el("span", "tiny-badge b-organic", "Organic"));
      if (item.limited_time_deal) badges.appendChild(el("span", "tiny-badge b-deal", "Deal"));
      if (item.is_best_seller) badges.appendChild(el("span", "tiny-badge b-best", "Best Seller"));
      if (item.climate_pledge_friendly) badges.appendChild(el("span", "tiny-badge b-climate", "Climate Pledge"));
      content.appendChild(badges);

      const priceBlock = el("div", "price-block");
      priceBlock.appendChild(el("span", "price-now", item.price));
      if (item.discount) {
        priceBlock.appendChild(el("span", "price-mrp", item.mrp));
        priceBlock.appendChild(el("span", "price-off", item.discount));
      }
      content.appendChild(priceBlock);

      content.appendChild(el("div", "unit-price", item.unit_price + " • " + item.category));

      const ratingRow = el("div", "rating-row");
      ratingRow.appendChild(el("span", "stars", "★ " + item.stars.toFixed(1)));
      ratingRow.appendChild(el("span", "review-count", item.total_reviews.toLocaleString("en-US") + " reviews"));
      content.appendChild(ratingRow);

      const foot = el("div", "card-meta-foot");
      foot.appendChild(el("span", "", item.delivery_slot));
      foot.appendChild(el("span", "asin-chip", item.asin));
      content.appendChild(foot);

      card.appendChild(content);
      els.productGrid.appendChild(card);
    });
  }

  function renderTable(items) {
    els.productTableBody.replaceChildren();
    items.forEach(function (item) {
      const tr = el("tr");
      tr.appendChild(el("td", "mono", item.position));
      tr.appendChild(el("td", "mono", item.asin));
      tr.appendChild(el("td", "table-title-cell", item.title));
      tr.appendChild(el("td", "", item.brand));
      tr.appendChild(el("td", "", item.category));
      tr.appendChild(el("td", "mono", item.price));
      tr.appendChild(el("td", "mono", item.mrp));
      tr.appendChild(el("td", "", item.unit_price));
      tr.appendChild(el("td", "", "★ " + item.stars.toFixed(1)));
      tr.appendChild(el("td", "mono", item.total_reviews.toLocaleString("en-US")));

      const badgeTd = el("td");
      const row = el("div", "badge-row");
      if (item.sponsored) row.appendChild(el("span", "tiny-badge b-best", "Ad"));
      if (item.is_organic_food) row.appendChild(el("span", "tiny-badge b-organic", "Organic"));
      if (item.is_prime) row.appendChild(el("span", "tiny-badge b-prime", "Prime"));
      if (item.limited_time_deal) row.appendChild(el("span", "tiny-badge b-deal", "Deal"));
      badgeTd.appendChild(row);
      tr.appendChild(badgeTd);

      tr.appendChild(el("td", "", item.delivery_slot));
      els.productTableBody.appendChild(tr);
    });
  }

  function renderFacets(res) {
    els.facetsContainer.replaceChildren();
    if (!res.filtering) {
      const note = el("div", "empty-state");
      note.appendChild(el("h3", "", "Filters not included for type=\"" + res.type + "\""));
      note.appendChild(el("p", "", "Switch Result Type to \"all\" or \"filtering\" and re-run to inspect category, brand, and dietary facets."));
      const switchBtn = el("button", "btn btn-primary btn-sm", "Switch to Filtering & Run");
      switchBtn.type = "button";
      switchBtn.addEventListener("click", function () {
        state.type = "filtering";
        renderDropdowns();
        syncConditionalRow();
        updatePayloadAndSnippets();
        runExtraction(false);
      });
      note.appendChild(switchBtn);
      els.facetsContainer.appendChild(note);
      return;
    }

    const filtering = res.filtering;

    function makeFacetBox(title, rows, onClickRow) {
      const box = el("div", "facet-box");
      box.appendChild(el("h3", "facet-title", title));
      const list = el("div", "facet-list");
      rows.forEach(function (r) {
        const btn = el("button", "facet-item");
        btn.type = "button";
        btn.appendChild(el("span", "", r.label));
        btn.appendChild(el("span", "facet-count", r.count));
        btn.addEventListener("click", function () { onClickRow(r.label); });
        list.appendChild(btn);
      });
      box.appendChild(list);
      els.facetsContainer.appendChild(box);
    }

    makeFacetBox(
      "Categories",
      filtering.categories.map(function (c) { return { label: c.name, count: c.count }; }),
      function (name) {
        state.clientCategory = state.clientCategory === name ? "" : name;
        state.clientBrand = "";
        setActiveView("cards");
        renderResults();
        showToast(state.clientCategory ? "Filtered by category: " + name : "Category filter cleared", "info");
      }
    );

    makeFacetBox(
      "Brands",
      filtering.brands.map(function (b) { return { label: b.name, count: b.count }; }),
      function (name) {
        state.clientBrand = state.clientBrand === name ? "" : name;
        state.clientCategory = "";
        setActiveView("cards");
        renderResults();
        showToast(state.clientBrand ? "Filtered by brand: " + name : "Brand filter cleared", "info");
      }
    );

    makeFacetBox(
      "Dietary & Deals",
      filtering.dietary.map(function (d) { return { label: d.label, count: d.count }; }),
      function (label) {
        state.clientFlag = label === "Organic" ? "organic" : label === "Limited Time Deal" ? "deal" : "all";
        syncFlagButtons();
        setActiveView("cards");
        renderResults();
      }
    );
  }

  function renderPagination(res) {
    if (!res.pagination) {
      els.paginationBar.classList.add("hidden");
      return;
    }

    const pg = res.pagination;
    els.paginationBar.replaceChildren();
    els.paginationBar.appendChild(
      el("span", "", "Page " + pg.current_page + " of " + pg.total_pages + " (API max " + pg.max_page + ") • " + pg.results_per_page + " groceries on this page")
    );

    const btns = el("div", "page-buttons");
    const prevBtn = el("button", "page-btn", "Prev");
    prevBtn.type = "button";
    prevBtn.disabled = pg.current_page <= 1;
    prevBtn.addEventListener("click", function () { goToPage(pg.current_page - 1); });
    btns.appendChild(prevBtn);

    [1, 2, 3, 4, 5].forEach(function (n) {
      const b = el("button", "page-btn" + (n === pg.current_page ? " active" : ""), String(n));
      b.type = "button";
      b.addEventListener("click", function () { goToPage(n); });
      btns.appendChild(b);
    });

    const nextBtn = el("button", "page-btn", "Next");
    nextBtn.type = "button";
    nextBtn.disabled = pg.current_page >= pg.total_pages;
    nextBtn.addEventListener("click", function () { goToPage(pg.current_page + 1); });
    btns.appendChild(nextBtn);

    els.paginationBar.appendChild(btns);
    els.paginationBar.classList.remove("hidden");
  }

  function goToPage(pageNum) {
    state.type = "pagination";
    state.page = Math.max(1, Math.min(MAX_PAGE, pageNum));
    els.pageInput.value = String(state.page);
    renderDropdowns();
    syncConditionalRow();
    updatePayloadAndSnippets();
    runExtraction(true);
  }

  function syncFlagButtons() {
    document.querySelectorAll(".mini-filter").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-flag") === state.clientFlag);
    });
  }

  function renderResults() {
    const res = state.lastResponse;
    if (!res) return;

    renderKpis(res);
    renderSpellCheck(res);
    renderPagination(res);

    const items = getFilteredItems();
    renderProductCards(items);
    renderTable(items);
    renderFacets(res);

    const cleanJson = getSerializableResponse(res);
    renderSyntaxJson(els.jsonOutput, cleanJson);
    const bytes = new Blob([JSON.stringify(cleanJson)]).size;
    els.jsonSizeBadge.textContent = (bytes / 1024).toFixed(1) + " KB";

    const showFilterBar = state.activeView === "cards" || state.activeView === "table";
    els.resultsFilterBar.classList.toggle("hidden", !showFilterBar);

    const showEmpty = showFilterBar && items.length === 0;
    els.emptyState.classList.toggle("hidden", !showEmpty);
    if (showEmpty) {
      els.viewCards.classList.add("hidden");
      els.viewTable.classList.add("hidden");
    } else {
      setActiveView(state.activeView, true);
    }
  }

  function setActiveView(view, skipEmptyToggle) {
    state.activeView = view;
    document.querySelectorAll("[data-view]").forEach(function (btn) {
      const active = btn.getAttribute("data-view") === view;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (!skipEmptyToggle) {
      els.emptyState.classList.add("hidden");
    }
    els.viewCards.classList.toggle("hidden", view !== "cards");
    els.viewTable.classList.toggle("hidden", view !== "table");
    els.viewFilters.classList.toggle("hidden", view !== "filters");
    els.viewJson.classList.toggle("hidden", view !== "json");
    els.viewRequest.classList.toggle("hidden", view !== "request");
    els.resultsFilterBar.classList.toggle("hidden", !(view === "cards" || view === "table"));
  }

  function runExtraction(silent) {
    if (state.isRunning) return;
    if (!syncValidationUI(true)) {
      showToast("Please fix the highlighted input fields.", "error");
      return;
    }

    state.isRunning = true;
    els.runBtn.disabled = true;
    els.runSpinner.classList.remove("hidden");
    els.runIcon.classList.add("hidden");
    els.runBtnLabel.textContent = "Extracting...";
    els.statusBadge.textContent = "Running";
    els.statusBadge.className = "status-pill status-running";

    const payload = buildPayload();
    updatePayloadAndSnippets();

    window.setTimeout(function () {
      state.lastResponse = buildSimulatedResponse(payload);
      state.clientCategory = "";
      state.clientBrand = "";
      renderResults();

      state.isRunning = false;
      els.runBtn.disabled = false;
      els.runSpinner.classList.add("hidden");
      els.runIcon.classList.remove("hidden");
      els.runBtnLabel.textContent = "Run Extractor";
      els.statusBadge.textContent = "200 OK • " + state.lastResponse.scraping_time;
      els.statusBadge.className = "status-pill status-success";

      if (!silent) {
        showToast("Extracted " + state.lastResponse._allItems.length + " Amazon Fresh items (" + payload.domain + ").", "success");
      }
    }, silent ? 120 : 480);
  }

  function csvSafeCell(value) {
    let str = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showToast(successMsg, "success"); },
        function () { showToast("Copy failed. Please copy manually.", "error"); }
      );
    } else {
      showToast("Clipboard API unavailable in this context.", "error");
    }
  }

  function renderPresets() {
    els.presetChips.replaceChildren();
    PRESETS.forEach(function (preset) {
      const chip = el("button", "preset-chip", preset.query);
      chip.type = "button";
      chip.addEventListener("click", function () {
        state.query = preset.query;
        state.type = preset.type;
        if (preset.sort) state.sort = preset.sort;
        if (preset.page) state.page = preset.page;
        els.queryInput.value = state.query;
        els.pageInput.value = String(state.page);
        document.querySelectorAll(".preset-chip").forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        renderDropdowns();
        syncConditionalRow();
        updatePayloadAndSnippets();
        runExtraction(false);
      });
      els.presetChips.appendChild(chip);
    });
  }

  function renderZipMatrix() {
    els.zipMatrixBody.replaceChildren();
    DOMAINS.forEach(function (d) {
      const tr = el("tr");
      const storeTd = el("td");
      storeTd.appendChild(el("span", "", d.flag + " "));
      storeTd.appendChild(el("code", "mono", d.domain));
      tr.appendChild(storeTd);
      tr.appendChild(el("td", "", d.currency + " (" + d.symbol + ")"));
      tr.appendChild(el("td", "", d.formatLabel));
      const exTd = el("td");
      exTd.appendChild(el("code", "mono", d.sampleZip));
      tr.appendChild(exTd);
      els.zipMatrixBody.appendChild(tr);
    });
  }

  function initEvents() {
    els.themeToggle.addEventListener("click", function () {
      const isDark = document.documentElement.classList.toggle("dark-theme");
      els.themeIconSun.classList.toggle("hidden", isDark);
      els.themeIconMoon.classList.toggle("hidden", !isDark);
    });

    setupDropdownToggle(els.domainDropdown, els.domainTrigger, els.domainMenu);
    setupDropdownToggle(els.typeDropdown, els.typeTrigger, els.typeMenu);
    setupDropdownToggle(els.sortDropdown, els.sortTrigger, els.sortMenu);

    document.addEventListener("click", function (evt) {
      if (
        !els.domainDropdown.contains(evt.target) &&
        !els.typeDropdown.contains(evt.target) &&
        !els.sortDropdown.contains(evt.target)
      ) {
        closeAllDropdowns();
      }
    });

    document.addEventListener("keydown", function (evt) {
      if (evt.key === "Escape") closeAllDropdowns();
    });

    els.queryInput.addEventListener("input", function () {
      state.query = els.queryInput.value;
      syncValidationUI(false);
      updatePayloadAndSnippets();
    });

    els.clearQueryBtn.addEventListener("click", function () {
      state.query = "";
      els.queryInput.value = "";
      els.queryInput.focus();
      syncValidationUI(false);
      updatePayloadAndSnippets();
    });

    els.zipInput.addEventListener("input", function () {
      state.delivery_zip = els.zipInput.value;
      syncValidationUI(false);
      updatePayloadAndSnippets();
    });

    els.clearZipBtn.addEventListener("click", function () {
      state.delivery_zip = "";
      els.zipInput.value = "";
      els.zipInput.focus();
      syncValidationUI(false);
      updatePayloadAndSnippets();
    });

    els.sampleZipBtn.addEventListener("click", function () {
      const meta = getDomainMeta(state.domain);
      state.delivery_zip = meta.sampleZip;
      els.zipInput.value = meta.sampleZip;
      syncValidationUI(false);
      updatePayloadAndSnippets();
      showToast("Filled sample ZIP for " + meta.domain + ": " + meta.sampleZip, "info");
    });

    els.pageInput.addEventListener("input", function () {
      state.page = els.pageInput.value;
      syncValidationUI(false);
      updatePayloadAndSnippets();
    });

    els.clearPageBtn.addEventListener("click", function () {
      state.page = "";
      els.pageInput.value = "";
      els.pageInput.focus();
      syncValidationUI(false);
      updatePayloadAndSnippets();
    });

    els.form.addEventListener("submit", function (evt) {
      evt.preventDefault();
      runExtraction(false);
    });

    els.resetBtn.addEventListener("click", function () {
      state.query = "milk";
      state.domain = "amazon.com";
      state.type = "all";
      state.delivery_zip = "10001";
      state.sort = "relevanceblender";
      state.page = 1;
      state.clientFilterText = "";
      state.clientFlag = "all";
      state.clientSort = "position";
      state.clientCategory = "";
      state.clientBrand = "";

      els.queryInput.value = state.query;
      els.zipInput.value = state.delivery_zip;
      els.pageInput.value = "1";
      els.resultSearchInput.value = "";
      els.clientSortSelect.value = "position";
      syncFlagButtons();
      renderDropdowns();
      syncConditionalRow();
      syncValidationUI(false);
      updatePayloadAndSnippets();
      runExtraction(true);
      showToast("Reset to default Amazon Fresh parameters.", "info");
    });

    document.querySelectorAll("[data-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const view = btn.getAttribute("data-view");
        setActiveView(view);
        if (state.lastResponse && (view === "cards" || view === "table")) {
          const empty = getFilteredItems().length === 0;
          els.emptyState.classList.toggle("hidden", !empty);
          if (empty) {
            els.viewCards.classList.add("hidden");
            els.viewTable.classList.add("hidden");
          }
        }
      });
    });

    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeLang = btn.getAttribute("data-lang");
        document.querySelectorAll("[data-lang]").forEach(function (b) {
          const active = b.getAttribute("data-lang") === state.activeLang;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        updatePayloadAndSnippets();
      });
    });

    els.resultSearchInput.addEventListener("input", function () {
      state.clientFilterText = els.resultSearchInput.value;
      renderResults();
    });

    els.clientSortSelect.addEventListener("change", function () {
      state.clientSort = els.clientSortSelect.value;
      renderResults();
    });

    document.querySelectorAll(".mini-filter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.clientFlag = btn.getAttribute("data-flag");
        syncFlagButtons();
        renderResults();
      });
    });

    els.clearResultFiltersBtn.addEventListener("click", function () {
      state.clientFilterText = "";
      state.clientFlag = "all";
      state.clientCategory = "";
      state.clientBrand = "";
      els.resultSearchInput.value = "";
      syncFlagButtons();
      renderResults();
    });

    els.copyJsonBtn.addEventListener("click", function () {
      if (!state.lastResponse) return;
      copyText(JSON.stringify(getSerializableResponse(state.lastResponse), null, 2), "Copied JSON response to clipboard.");
    });

    els.downloadJsonBtn.addEventListener("click", function () {
      if (!state.lastResponse) return;
      const safeName = state.query.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "groceries";
      downloadFile(
        "amazon_fresh_" + safeName + ".json",
        JSON.stringify(getSerializableResponse(state.lastResponse), null, 2),
        "application/json"
      );
      showToast("Downloaded JSON export.", "success");
    });

    els.downloadCsvBtn.addEventListener("click", function () {
      if (!state.lastResponse) return;
      const headers = ["Position", "ASIN", "Title", "Brand", "Category", "Price", "MRP", "Discount", "Unit Price", "Currency", "Stars", "Reviews", "Prime", "Organic", "Sponsored", "Deal", "Delivery Slot", "URL"];
      const rows = getFilteredItems().map(function (r) {
        return [
          r.position, r.asin, r.title, r.brand, r.category, r.price, r.mrp,
          r.discount || "", r.unit_price, r.currency, r.stars, r.total_reviews,
          r.is_prime, r.is_organic_food, r.sponsored, r.limited_time_deal, r.delivery_slot, r.url
        ].map(csvSafeCell).join(",");
      });
      const csv = [headers.map(csvSafeCell).join(",")].concat(rows).join("\r\n");
      const safeName = state.query.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "groceries";
      downloadFile("amazon_fresh_" + safeName + ".csv", csv, "text/csv;charset=utf-8");
      showToast("Exported " + rows.length + " rows to CSV.", "success");
    });

    els.copySnippetBtn.addEventListener("click", function () {
      copyText(els.snippetOutput.textContent || "", "Copied " + state.activeLang.toUpperCase() + " snippet.");
    });
  }

  function init() {
    renderPresets();
    renderZipMatrix();
    renderDropdowns();
    syncConditionalRow();
    updatePayloadAndSnippets();
    initEvents();
    runExtraction(true);
  }

  init();
})();
