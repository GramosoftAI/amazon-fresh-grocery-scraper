import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import ApiKeyPanel from "./components/ApiKeyPanel";
import CustomDropdown, { type DropdownOption } from "./components/CustomDropdown";
import GroceryIcon from "./components/GroceryIcon";
import JsonViewer from "./components/JsonViewer";
import {
  DEFAULT_API_ENDPOINT,
  DOMAINS,
  MAX_PAGE,
  PRESETS,
  RESULT_TYPES,
  SORT_OPTIONS,
  getDomainMeta,
  getTypeMeta,
} from "./config/amazonFresh";
import { buildSimulatedResponse } from "./data/mockCatalog";
import { runLiveAmazonFreshExtraction } from "./services/amazonFreshApi";
import type {
  AmazonFreshDomain,
  AmazonFreshRequestPayload,
  AmazonFreshResultType,
  AmazonFreshSort,
  ClientSort,
  FlagFilter,
  NormalizedFreshResponse,
  OutputView,
  RunMode,
  SnippetLang,
  ToastItem,
} from "./types/fresh";
import { buildCsv, copyToClipboard, downloadFile, sanitizeFilenameSegment } from "./utils/export";
import {
  isSafeHttpUrl,
  maskApiKey,
  validateApiKey,
  validateEndpointUrl,
  validatePage,
  validateQuery,
  validateZip,
} from "./utils/validation";

const DOMAIN_OPTIONS: DropdownOption[] = DOMAINS.map((d) => ({
  value: d.domain,
  title: d.domain,
  subtitle: `${d.country} • ${d.currency}`,
  flag: d.flag,
  badge: d.code,
  mono: true,
}));

const TYPE_OPTIONS: DropdownOption[] = RESULT_TYPES.map((t) => ({
  value: t.value,
  title: t.label,
  subtitle: t.desc,
}));

const SORT_DROPDOWN_OPTIONS: DropdownOption[] = SORT_OPTIONS.map((s) => ({
  value: s.value,
  title: s.label,
  subtitle: s.desc,
}));

export default function App() {
  const [darkTheme, setDarkTheme] = useState(false);

  // Manual API key state (stored in React memory only — never localStorage/sessionStorage)
  const [runMode, setRunMode] = useState<RunMode>("demo");
  const [apiKey, setApiKey] = useState("");
  const [endpoint, setEndpoint] = useState(DEFAULT_API_ENDPOINT);

  // Extractor parameters
  const [query, setQuery] = useState("milk");
  const [domain, setDomain] = useState<AmazonFreshDomain>("amazon.com");
  const [resultType, setResultType] = useState<AmazonFreshResultType>("all");
  const [deliveryZip, setDeliveryZip] = useState("10001");
  const [sort, setSort] = useState<AmazonFreshSort>("relevanceblender");
  const [pageInput, setPageInput] = useState("1");
  const [activePreset, setActivePreset] = useState<string>("milk");
  const [showErrors, setShowErrors] = useState(false);

  // Results & UI state
  const [isRunning, setIsRunning] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [response, setResponse] = useState<NormalizedFreshResponse | null>(null);
  const [activeView, setActiveView] = useState<OutputView>("cards");
  const [activeLang, setActiveLang] = useState<SnippetLang>("curl");
  const [statusLabel, setStatusLabel] = useState("Ready");
  const [statusTone, setStatusTone] = useState<"idle" | "running" | "success" | "error">("idle");

  // Client-side result filtering
  const [clientFilterText, setClientFilterText] = useState("");
  const [clientFlag, setClientFlag] = useState<FlagFilter>("all");
  const [clientSort, setClientSort] = useState<ClientSort>("position");
  const [clientCategory, setClientCategory] = useState("");
  const [clientBrand, setClientBrand] = useState("");

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark-theme", darkTheme);
  }, [darkTheme]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const notify = useCallback((message: string, kind: "success" | "error" | "info" = "info") => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const domainMeta = useMemo(() => getDomainMeta(domain), [domain]);
  const typeMeta = useMemo(() => getTypeMeta(resultType), [resultType]);

  const queryCheck = useMemo(() => validateQuery(query), [query]);
  const zipCheck = useMemo(() => validateZip(deliveryZip, domain), [deliveryZip, domain]);
  const pageCheck = useMemo(
    () => (resultType === "pagination" ? validatePage(pageInput) : { valid: true }),
    [resultType, pageInput]
  );

  const payload = useMemo<AmazonFreshRequestPayload>(() => {
    const body: AmazonFreshRequestPayload = {
      query: query.trim(),
      domain,
      type: resultType,
      delivery_zip: deliveryZip.trim(),
    };
    if (resultType === "sorting") body.sort = sort;
    if (resultType === "pagination") body.page = Number(pageInput) || 1;
    return body;
  }, [query, domain, resultType, deliveryZip, sort, pageInput]);

  const snippetInfo = useMemo(() => {
    const payloadPretty = JSON.stringify(payload, null, 2);
    const payloadCompact = JSON.stringify(payload);
    const targetUrl = endpoint.trim() || DEFAULT_API_ENDPOINT;

    if (activeLang === "curl") {
      return {
        filename: "amazon_fresh.sh",
        code: [
          `curl -X POST "${targetUrl}" \\`,
          `  -H "X-API-Key: gc-YOUR_API_KEY" \\`,
          `  -H "Content-Type: application/json" \\`,
          `  -d '${payloadCompact.replace(/'/g, "'\\''")}'`,
        ].join("\n"),
      };
    }
    if (activeLang === "python") {
      return {
        filename: "amazon_fresh.py",
        code: [
          "import os",
          "import requests",
          "",
          'API_KEY = os.environ["GCRAWL_API_KEY"]',
          `url = "${targetUrl}"`,
          `payload = ${payloadPretty
            .replace(/\btrue\b/g, "True")
            .replace(/\bfalse\b/g, "False")
            .replace(/\bnull\b/g, "None")}`,
          "",
          "res = requests.post(",
          "    url,",
          '    headers={"X-API-Key": API_KEY, "Content-Type": "application/json"},',
          "    json=payload,",
          "    timeout=30,",
          ")",
          "res.raise_for_status()",
          "print(res.json())",
        ].join("\n"),
      };
    }
    if (activeLang === "javascript") {
      return {
        filename: "amazon_fresh.js",
        code: [
          "// Pass X-API-Key manually in session memory or proxy via a server-side BFF.",
          `const response = await fetch("${targetUrl}", {`,
          '  method: "POST",',
          "  headers: {",
          '    "Content-Type": "application/json",',
          '    "X-API-Key": userEnteredApiKey,',
          "  },",
          `  body: JSON.stringify(${payloadPretty}),`,
          "});",
          "",
          "if (!response.ok) {",
          '  throw new Error("Extraction failed: " + response.status);',
          "}",
          "",
          "const data = await response.json();",
          "console.log(data.organic_results);",
        ].join("\n"),
      };
    }
    return {
      filename: "amazon_fresh.mjs",
      code: [
        "const apiKey = process.env.GCRAWL_API_KEY;",
        "if (!apiKey) throw new Error('Missing GCRAWL_API_KEY');",
        "",
        `const res = await fetch("${targetUrl}", {`,
        '  method: "POST",',
        "  headers: {",
        '    "X-API-Key": apiKey,',
        '    "Content-Type": "application/json",',
        "  },",
        `  body: JSON.stringify(${payloadPretty}),`,
        "});",
        "",
        "const data = await res.json();",
        "console.log(data);",
      ].join("\n"),
    };
  }, [payload, activeLang, endpoint]);

  const executeExtraction = useCallback(
    async (
      overridePayload?: AmazonFreshRequestPayload,
      options?: { silent?: boolean; forceMode?: RunMode }
    ) => {
      const targetPayload = overridePayload || payload;
      const modeToUse = options?.forceMode || runMode;
      const silent = Boolean(options?.silent);

      const qRes = validateQuery(targetPayload.query);
      const zRes = validateZip(targetPayload.delivery_zip, targetPayload.domain);
      const pRes =
        targetPayload.type === "pagination"
          ? validatePage(String(targetPayload.page ?? ""))
          : { valid: true };

      if (!qRes.valid || !zRes.valid || !pRes.valid) {
        setShowErrors(true);
        notify("Please fix the highlighted input fields.", "error");
        return;
      }

      if (modeToUse === "live") {
        const keyCheck = validateApiKey(apiKey);
        if (!keyCheck.valid) {
          setApiError(keyCheck.message || "Enter your GcrawlAI API Key to run Live API requests.");
          setStatusLabel("Key Required");
          setStatusTone("error");
          notify("Enter and apply your GcrawlAI API Key in the panel above.", "error");
          document.getElementById("apiKeyInput")?.focus();
          return;
        }
        const epCheck = validateEndpointUrl(endpoint);
        if (!epCheck.valid) {
          setApiError(epCheck.message || "Invalid endpoint URL.");
          setStatusLabel("Invalid URL");
          setStatusTone("error");
          notify(epCheck.message || "Invalid endpoint URL.", "error");
          return;
        }
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsRunning(true);
      setApiError(null);
      setStatusLabel(modeToUse === "live" ? "Calling API..." : "Running Demo...");
      setStatusTone("running");

      if (modeToUse === "demo") {
        window.setTimeout(() => {
          if (controller.signal.aborted) return;
          const sim = buildSimulatedResponse(targetPayload, endpoint);
          setResponse(sim);
          setClientCategory("");
          setClientBrand("");
          setIsRunning(false);
          setStatusLabel(`200 OK • Demo • ${sim.scraping_time}`);
          setStatusTone("success");
          if (!silent) {
            notify(`Extracted ${sim.items.length} demo items (${targetPayload.domain}).`, "success");
          }
        }, silent ? 80 : 380);
        return;
      }

      try {
        const liveRes = await runLiveAmazonFreshExtraction({
          endpoint,
          apiKey,
          payload: targetPayload,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setResponse(liveRes);
        setClientCategory("");
        setClientBrand("");
        setStatusLabel(`${liveRes.status_code} OK • Live • ${liveRes.scraping_time}`);
        setStatusTone("success");
        if (!silent) {
          notify(`Live extraction returned ${liveRes.items.length} items (${liveRes.domain}).`, "success");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.name === "TypeError"
              ? "Network or CORS error calling the endpoint. Open 'Endpoint' in the API Key panel and switch to Vite Dev Proxy (/gc/api/v1/amazon-fresh) for local dev."
              : err.message
            : "Live extraction failed.";
        setApiError(message);
        setStatusLabel("Error");
        setStatusTone("error");
        notify("Live API request failed. See banner for details.", "error");
      } finally {
        if (!controller.signal.aborted) {
          setIsRunning(false);
        }
      }
    },
    [payload, runMode, apiKey, endpoint, notify]
  );

  // Load initial demo view on first mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    void executeExtraction(undefined, { silent: true, forceMode: "demo" });
  }, [executeExtraction]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void executeExtraction();
  };

  const handleDomainChange = (nextDomain: string) => {
    const typed = nextDomain as AmazonFreshDomain;
    const meta = getDomainMeta(typed);
    setDomain(typed);
    setDeliveryZip(meta.sampleZip);
    const nextPayload: AmazonFreshRequestPayload = {
      query: query.trim(),
      domain: typed,
      type: resultType,
      delivery_zip: meta.sampleZip,
      ...(resultType === "sorting" ? { sort } : {}),
      ...(resultType === "pagination" ? { page: Number(pageInput) || 1 } : {}),
    };
    if (runMode === "demo") {
      void executeExtraction(nextPayload, { silent: true, forceMode: "demo" });
    }
  };

  const handlePresetClick = (presetQuery: string, presetType: AmazonFreshResultType, presetSort?: AmazonFreshSort, presetPage?: number) => {
    setActivePreset(presetQuery);
    setQuery(presetQuery);
    setResultType(presetType);
    const nextSort = presetSort || sort;
    const nextPage = presetPage || Number(pageInput) || 1;
    if (presetSort) setSort(presetSort);
    if (presetPage) setPageInput(String(presetPage));

    const nextPayload: AmazonFreshRequestPayload = {
      query: presetQuery,
      domain,
      type: presetType,
      delivery_zip: deliveryZip.trim() || domainMeta.sampleZip,
      ...(presetType === "sorting" ? { sort: nextSort } : {}),
      ...(presetType === "pagination" ? { page: nextPage } : {}),
    };
    if (!deliveryZip.trim()) setDeliveryZip(domainMeta.sampleZip);
    void executeExtraction(nextPayload, { silent: false });
  };

  const handleReset = () => {
    setQuery("milk");
    setDomain("amazon.com");
    setResultType("all");
    setDeliveryZip("10001");
    setSort("relevanceblender");
    setPageInput("1");
    setActivePreset("milk");
    setShowErrors(false);
    setApiError(null);
    setClientFilterText("");
    setClientFlag("all");
    setClientSort("position");
    setClientCategory("");
    setClientBrand("");

    const defaultPayload: AmazonFreshRequestPayload = {
      query: "milk",
      domain: "amazon.com",
      type: "all",
      delivery_zip: "10001",
    };
    void executeExtraction(defaultPayload, { silent: true, forceMode: "demo" });
    notify("Reset extractor parameters to defaults.", "info");
  };

  const filteredItems = useMemo(() => {
    if (!response) return [];
    let items = [...response.items];

    const q = clientFilterText.trim().toLowerCase();
    if (q) {
      items = items.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.brand.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.asin.toLowerCase().includes(q)
      );
    }

    if (clientCategory) items = items.filter((r) => r.category === clientCategory);
    if (clientBrand) items = items.filter((r) => r.brand === clientBrand);

    if (clientFlag === "organic") items = items.filter((r) => r.is_organic_food);
    else if (clientFlag === "prime") items = items.filter((r) => r.is_prime);
    else if (clientFlag === "deal") items = items.filter((r) => r.limited_time_deal);
    else if (clientFlag === "sponsored") items = items.filter((r) => r.sponsored);

    if (clientSort === "price-asc") items.sort((a, b) => a.extracted_price - b.extracted_price);
    else if (clientSort === "price-desc") items.sort((a, b) => b.extracted_price - a.extracted_price);
    else if (clientSort === "rating-desc") items.sort((a, b) => b.stars - a.stars || b.total_reviews - a.total_reviews);
    else if (clientSort === "reviews-desc") items.sort((a, b) => b.total_reviews - a.total_reviews);

    return items;
  }, [response, clientFilterText, clientCategory, clientBrand, clientFlag, clientSort]);

  const avgRating = useMemo(() => {
    if (!response || response.items.length === 0) return "—";
    const rated = response.items.filter((r) => r.stars > 0);
    if (rated.length === 0) return "—";
    return (rated.reduce((acc, r) => acc + r.stars, 0) / rated.length).toFixed(2);
  }, [response]);

  const jsonBytesLabel = useMemo(() => {
    if (!response) return "";
    const bytes = new Blob([JSON.stringify(response.raw)]).size;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }, [response]);

  const showFilterBar = activeView === "cards" || activeView === "table";
  const showEmpty = Boolean(response) && showFilterBar && filteredItems.length === 0;

  const handleGoToPage = (targetPage: number) => {
    const safePage = Math.max(1, Math.min(MAX_PAGE, targetPage));
    setResultType("pagination");
    setPageInput(String(safePage));
    const nextPayload: AmazonFreshRequestPayload = {
      query: query.trim(),
      domain,
      type: "pagination",
      delivery_zip: deliveryZip.trim(),
      page: safePage,
    };
    void executeExtraction(nextPayload, { silent: true });
  };

  const handleCopyJson = async () => {
    if (!response) return;
    const ok = await copyToClipboard(JSON.stringify(response.raw, null, 2));
    notify(ok ? "Copied JSON response to clipboard." : "Copy failed. Please copy manually.", ok ? "success" : "error");
  };

  const handleDownloadJson = () => {
    if (!response) return;
    downloadFile(
      `amazon_fresh_${sanitizeFilenameSegment(query)}.json`,
      JSON.stringify(response.raw, null, 2),
      "application/json"
    );
    notify("Downloaded JSON export.", "success");
  };

  const handleDownloadCsv = () => {
    if (!response) return;
    const csv = buildCsv(filteredItems);
    downloadFile(
      `amazon_fresh_${sanitizeFilenameSegment(query)}.csv`,
      csv,
      "text/csv;charset=utf-8"
    );
    notify(`Exported ${filteredItems.length} rows to CSV.`, "success");
  };

  const handleCopySnippet = async () => {
    const ok = await copyToClipboard(snippetInfo.code);
    notify(ok ? `Copied ${activeLang.toUpperCase()} snippet.` : "Copy failed.", ok ? "success" : "error");
  };

  return (
    <div className="app-shell">
      <header className="navbar" id="top">
        <div className="container navbar-inner">
          <a className="brand" href="#top" aria-label="GcrawlAI Amazon Fresh Extractor Home">
            <span className="brand-logo" aria-hidden="true">
              <svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 10h18l-1.6 11a2 2 0 0 1-2 1.7H8.6a2 2 0 0 1-2-1.7L5 10Z" />
                <path d="M9 10V7.5a5 5 0 0 1 10 0V10" />
                <path d="M14 14.5c2.2 0 3.6 1.3 3.6 3.5-2.2 0-3.6-1.3-3.6-3.5Z" />
                <path d="M14 18c-1.8 0-3-1.1-3-2.9 1.8 0 3 1.1 3 2.9Z" />
              </svg>
            </span>
            <span className="brand-text">
              <span className="brand-name">GcrawlAI</span>
              <span className="brand-sub">Amazon Fresh Extractor</span>
            </span>
          </a>

          <nav className="nav-links" aria-label="Primary sections">
            <a href="#api-key-setup" className="nav-link">API Key</a>
            <a href="#extractor" className="nav-link active">Extractor</a>
            <a href="#results" className="nav-link">Results</a>
            <a href="#api-docs" className="nav-link">API Schema</a>
            <a href="#code-snippets" className="nav-link">Code</a>
          </nav>

          <div className="nav-actions">
            <a href="#api-key-setup" className={`nav-mode-pill ${runMode === "live" ? "live" : "demo"}`}>
              <span className="nav-mode-dot" aria-hidden="true" />
              {runMode === "live" && apiKey
                ? `Live • ${maskApiKey(apiKey)}`
                : runMode === "live"
                  ? "Live • Key Needed"
                  : "Demo Mode"}
            </a>

            <button
              type="button"
              className="icon-btn"
              aria-label="Toggle color theme"
              title="Toggle light/dark theme"
              onClick={() => setDarkTheme((prev) => !prev)}
            >
              {darkTheme ? (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* Hero */}
        <section className="hero">
          <div className="container">
            <div className="breadcrumb" aria-label="Breadcrumb">
              <span>Extractors</span>
              <span className="breadcrumb-sep">/</span>
              <span>Amazon</span>
              <span className="breadcrumb-sep">/</span>
              <span className="breadcrumb-current">Fresh Groceries</span>
            </div>

            <div className="hero-top">
              <div className="hero-copy">
                <div className="hero-badges">
                  <span className="pill pill-fresh">
                    <span className="status-dot" aria-hidden="true" />
                    Amazon Fresh
                  </span>
                  <span className="pill pill-blue">React + TypeScript + Vite</span>
                  <span className="pill pill-neutral">Manual API Key Ready</span>
                </div>
                <h1>Extract Amazon Fresh Groceries</h1>
                <p className="hero-desc">
                  Search Amazon Fresh across 5 regional stores by keyword, delivery ZIP/postal code, result type,
                  sorting mode, and page number. Enter your own GcrawlAI API Key for live JSON extraction or test immediately in Demo Mode.
                </p>
              </div>

              <div className="hero-stats" aria-label="Extractor capabilities">
                <div className="stat-card">
                  <span className="stat-value">5</span>
                  <span className="stat-label">Regional Stores</span>
                </div>
                <div className="stat-card">
                  <span className="stat-value">5</span>
                  <span className="stat-label">Result Types</span>
                </div>
                <div className="stat-card">
                  <span className="stat-value">6</span>
                  <span className="stat-label">Sort Options</span>
                </div>
                <div className="stat-card">
                  <span className="stat-value">20</span>
                  <span className="stat-label">Max Pages</span>
                </div>
              </div>
            </div>

            <div className="preset-bar" aria-label="Quick grocery search presets">
              <span className="preset-label">Try preset:</span>
              <div className="preset-chips">
                {PRESETS.map((preset) => (
                  <button
                    key={`${preset.query}-${preset.type}`}
                    type="button"
                    className={`preset-chip${activePreset === preset.query ? " active" : ""}`}
                    onClick={() => handlePresetClick(preset.query, preset.type, preset.sort, preset.page)}
                  >
                    {preset.query}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Manual API Key Panel */}
        <ApiKeyPanel
          mode={runMode}
          apiKey={apiKey}
          endpoint={endpoint}
          onModeChange={(nextMode) => {
            setRunMode(nextMode);
            setApiError(null);
          }}
          onApplyApiKey={(key) => {
            setApiKey(key);
            setApiError(null);
          }}
          onClearApiKey={() => {
            setApiKey("");
            setApiError(null);
          }}
          onEndpointChange={setEndpoint}
          onNotify={notify}
        />

        {/* Extractor Form */}
        <section className="container section-block" id="extractor" aria-labelledby="paramsHeading">
          <div className="card extractor-card">
            <div className="card-header">
              <div>
                <h2 id="paramsHeading" className="card-title">Fresh Parameters</h2>
                <p className="card-subtitle">Amazon Fresh Input • Live ZIP/postal code validation per domain</p>
              </div>
              <div className="header-mode-note">
                <span className={`sim-badge${runMode === "live" ? " live-badge" : ""}`}>
                  <span className="sim-dot" aria-hidden="true" />
                  {runMode === "live" ? "Live API Mode" : "Local Demo Mode"}
                </span>
              </div>
            </div>

            <form id="extractorForm" onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                {/* Query */}
                <div className="field-group">
                  <label htmlFor="queryInput" className="field-label">
                    Search Query / Keyword <span className="req">*</span>
                  </label>
                  <div className="input-wrap">
                    <input
                      id="queryInput"
                      name="query"
                      type="text"
                      autoComplete="off"
                      maxLength={120}
                      disabled={isRunning}
                      placeholder="e.g. milk, organic eggs, fresh vegetables..."
                      value={query}
                      className={showErrors && !queryCheck.valid ? "invalid" : undefined}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    {query && (
                      <button
                        type="button"
                        className="clear-btn"
                        aria-label="Clear search query"
                        onClick={() => setQuery("")}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  {showErrors && !queryCheck.valid && (
                    <p className="field-error" role="alert">
                      {queryCheck.message}
                    </p>
                  )}
                </div>

                {/* Domain */}
                <div className="field-group">
                  <label id="domainLabel" className="field-label">
                    Domain Name <span className="req">*</span>
                  </label>
                  <CustomDropdown
                    id="domainTrigger"
                    labelId="domainLabel"
                    value={domain}
                    options={DOMAIN_OPTIONS}
                    disabled={isRunning}
                    onChange={handleDomainChange}
                  />
                  <p className="field-hint">
                    {domainMeta.country} store • Currency {domainMeta.currency} ({domainMeta.symbol})
                  </p>
                </div>

                {/* Result Type */}
                <div className="field-group">
                  <label id="typeLabel" className="field-label">
                    Result Type <span className="req">*</span>
                  </label>
                  <CustomDropdown
                    id="typeTrigger"
                    labelId="typeLabel"
                    value={resultType}
                    options={TYPE_OPTIONS}
                    disabled={isRunning}
                    onChange={(val) => {
                      const next = val as AmazonFreshResultType;
                      setResultType(next);
                      if (next === "pagination" && !pageInput.trim()) setPageInput("1");
                    }}
                  />
                  <p className="field-hint">{typeMeta.desc}</p>
                </div>

                {/* Delivery Zip */}
                <div className="field-group">
                  <div className="label-row">
                    <label htmlFor="zipInput" className="field-label">
                      Delivery Zipcode <span className="req">*</span>
                    </label>
                    <button
                      type="button"
                      className="text-link-btn"
                      onClick={() => {
                        setDeliveryZip(domainMeta.sampleZip);
                        notify(`Filled sample ZIP for ${domainMeta.domain}: ${domainMeta.sampleZip}`, "info");
                      }}
                    >
                      Use sample
                    </button>
                  </div>
                  <div className="input-wrap">
                    <input
                      id="zipInput"
                      name="delivery_zip"
                      type="text"
                      autoComplete="off"
                      maxLength={16}
                      disabled={isRunning}
                      placeholder={domainMeta.placeholder}
                      value={deliveryZip}
                      className={(showErrors || deliveryZip.trim().length > 0) && !zipCheck.valid ? "invalid" : undefined}
                      onChange={(e) => setDeliveryZip(e.target.value)}
                    />
                    {deliveryZip && (
                      <button
                        type="button"
                        className="clear-btn"
                        aria-label="Clear delivery zipcode"
                        onClick={() => setDeliveryZip("")}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  {(showErrors || deliveryZip.trim().length > 0) && !zipCheck.valid ? (
                    <p className="field-error" role="alert">
                      {zipCheck.message}
                    </p>
                  ) : (
                    <p className="field-hint">{domainMeta.hint}</p>
                  )}
                </div>
              </div>

              {(resultType === "sorting" || resultType === "pagination") && (
                <div className="conditional-row">
                  {resultType === "sorting" && (
                    <div className="field-group conditional-field">
                      <label id="sortLabel" className="field-label">
                        Sort By <span className="opt">(Optional)</span>
                      </label>
                      <CustomDropdown
                        id="sortTrigger"
                        labelId="sortLabel"
                        value={sort}
                        options={SORT_DROPDOWN_OPTIONS}
                        disabled={isRunning}
                        onChange={(val) => setSort(val as AmazonFreshSort)}
                      />
                      <p className="field-hint">
                        Parameter used for sorting results. Defaults to <code className="mono">Featured</code>.
                      </p>
                    </div>
                  )}

                  {resultType === "pagination" && (
                    <div className="field-group conditional-field">
                      <label htmlFor="pageInput" className="field-label">
                        Page Number <span className="req">*</span> <span className="opt">(Default 1, max {MAX_PAGE})</span>
                      </label>
                      <div className="input-wrap">
                        <input
                          id="pageInput"
                          name="page"
                          type="number"
                          min={1}
                          max={MAX_PAGE}
                          step={1}
                          inputMode="numeric"
                          disabled={isRunning}
                          placeholder={`e.g. 1 (default, max ${MAX_PAGE})`}
                          value={pageInput}
                          className={!pageCheck.valid ? "invalid" : undefined}
                          onChange={(e) => setPageInput(e.target.value)}
                        />
                        {pageInput && (
                          <button
                            type="button"
                            className="clear-btn"
                            aria-label="Clear page number"
                            onClick={() => setPageInput("")}
                          >
                            ×
                          </button>
                        )}
                      </div>
                      {!pageCheck.valid ? (
                        <p className="field-error" role="alert">
                          {pageCheck.message}
                        </p>
                      ) : (
                        <p className="field-hint">Defines the page number (1 is first page, max {MAX_PAGE}).</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="form-footer">
                <div className="live-payload-preview">
                  <span className="payload-label">Payload</span>
                  <code className="mono payload-code">{JSON.stringify(payload)}</code>
                </div>
                <div className="form-buttons">
                  <button type="button" className="btn btn-secondary" onClick={handleReset} disabled={isRunning}>
                    Reset
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isRunning}>
                    {isRunning ? (
                      <span className="spinner" aria-hidden="true" />
                    ) : (
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polygon points="6 3 20 12 6 21 6 3" />
                      </svg>
                    )}
                    <span>{isRunning ? "Extracting..." : runMode === "live" ? "Run Live Extractor" : "Run Demo Extractor"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* Results */}
        <section className="container section-block" id="results" aria-labelledby="resultsHeading">
          <div className="card results-card">
            <div className="results-toolbar">
              <div className="results-heading-wrap">
                <h2 id="resultsHeading" className="card-title">Extraction Output</h2>
                <span className={`status-pill status-${statusTone}`}>{statusLabel}</span>
              </div>

              <div className="view-tabs" role="tablist" aria-label="Output view modes">
                {(["cards", "table", "filters", "json", "request"] as OutputView[]).map((view) => (
                  <button
                    key={view}
                    type="button"
                    role="tab"
                    className={`tab-btn${activeView === view ? " active" : ""}`}
                    aria-selected={activeView === view}
                    onClick={() => setActiveView(view)}
                  >
                    {view === "json" ? "JSON" : view.charAt(0).toUpperCase() + view.slice(1)}
                  </button>
                ))}
              </div>

              <div className="export-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyJson} disabled={!response}>
                  Copy JSON
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadJson} disabled={!response}>
                  Download JSON
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadCsv} disabled={!response}>
                  Export CSV
                </button>
              </div>
            </div>

            {apiError && (
              <div className="error-banner" role="alert">
                <div>
                  <strong>Live API Error:</strong> {apiError}
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setApiError(null)}>
                  Dismiss
                </button>
              </div>
            )}

            {response && (
              <div className="kpi-strip">
                <div className="kpi-item">
                  <span className="kpi-label">Results</span>
                  <span className="kpi-value">{response.items.length}</span>
                </div>
                <div className="kpi-item">
                  <span className="kpi-label">Organic / Ads</span>
                  <span className="kpi-value">
                    {response.organic_count} / {response.ad_count}
                  </span>
                </div>
                <div className="kpi-item">
                  <span className="kpi-label">Avg. Rating</span>
                  <span className="kpi-value">{avgRating === "—" ? "—" : `★ ${avgRating}`}</span>
                </div>
                <div className="kpi-item">
                  <span className="kpi-label">Domain</span>
                  <span className="kpi-value">{response.domain}</span>
                </div>
                <div className="kpi-item">
                  <span className="kpi-label">Delivery ZIP</span>
                  <span className="kpi-value">{response.delivery_zip}</span>
                </div>
                <div className="kpi-item">
                  <span className="kpi-label">Source / Time</span>
                  <span className="kpi-value">
                    {response.source === "live" ? "Live" : "Demo"} • {response.scraping_time}
                  </span>
                </div>
              </div>
            )}

            {response?.spell_check?.has_suggestion && response.spell_check.suggested_query && (
              <div className="spell-banner" role="status">
                <div>
                  Spell Check suggestion for{" "}
                  <strong className="mono">&quot;{response.spell_check.original_query}&quot;</strong> — Did you mean{" "}
                  <strong>&quot;{response.spell_check.suggested_query}&quot;</strong>?
                </div>
                <button
                  type="button"
                  className="spell-btn"
                  onClick={() => {
                    const suggested = response.spell_check!.suggested_query!;
                    setQuery(suggested);
                    void executeExtraction({
                      ...payload,
                      query: suggested,
                    });
                  }}
                >
                  Search &quot;{response.spell_check.suggested_query}&quot;
                </button>
              </div>
            )}

            {showFilterBar && response && (
              <div className="results-filter-bar">
                <div className="filter-search-wrap">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Filter extracted groceries by title, brand, ASIN..."
                    autoComplete="off"
                    value={clientFilterText}
                    onChange={(e) => setClientFilterText(e.target.value)}
                  />
                </div>

                <div className="filter-pills">
                  {(["all", "organic", "prime", "deal", "sponsored"] as FlagFilter[]).map((flag) => (
                    <button
                      key={flag}
                      type="button"
                      className={`mini-filter${clientFlag === flag ? " active" : ""}`}
                      onClick={() => setClientFlag(flag)}
                    >
                      {flag === "deal" ? "Deals" : flag.charAt(0).toUpperCase() + flag.slice(1)}
                    </button>
                  ))}
                </div>

                <select
                  className="mini-select"
                  aria-label="Sort displayed results"
                  value={clientSort}
                  onChange={(e) => setClientSort(e.target.value as ClientSort)}
                >
                  <option value="position">Order: Extracted</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating-desc">Highest Rated</option>
                  <option value="reviews-desc">Most Reviewed</option>
                </select>
              </div>
            )}

            <div className="results-body">
              {activeView === "cards" && !showEmpty && (
                <div className="product-grid">
                  {filteredItems.map((item) => (
                    <article key={`${item.asin}-${item.position}`} className="product-card">
                      <div className="product-thumb">
                        <span className="product-pos">#{item.position}</span>
                        {item.sponsored && <span className="product-ad-tag">Sponsored</span>}
                        {item.image_url && isSafeHttpUrl(item.image_url) ? (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="product-img"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <GroceryIcon type={item.icon} />
                        )}
                      </div>

                      <div className="product-content">
                        <span className="product-brand">{item.brand}</span>
                        <h3 className="product-title">{item.title}</h3>

                        <div className="badge-row">
                          {item.is_prime && <span className="tiny-badge b-prime">Prime Fresh</span>}
                          {item.is_organic_food && <span className="tiny-badge b-organic">Organic</span>}
                          {item.limited_time_deal && <span className="tiny-badge b-deal">Deal</span>}
                          {item.is_best_seller && <span className="tiny-badge b-best">Best Seller</span>}
                          {item.climate_pledge_friendly && <span className="tiny-badge b-climate">Climate Pledge</span>}
                        </div>

                        <div className="price-block">
                          <span className="price-now">{item.price}</span>
                          {item.discount && item.mrp && (
                            <>
                              <span className="price-mrp">{item.mrp}</span>
                              <span className="price-off">{item.discount}</span>
                            </>
                          )}
                        </div>

                        <div className="unit-price">
                          {item.unit_price ? `${item.unit_price} • ` : ""}
                          {item.category}
                        </div>

                        <div className="rating-row">
                          <span className="stars">{item.stars > 0 ? `★ ${item.stars.toFixed(1)}` : "—"}</span>
                          <span className="review-count">{item.total_reviews.toLocaleString("en-US")} reviews</span>
                        </div>

                        <div className="card-meta-foot">
                          <span>{item.delivery_slot}</span>
                          <span className="asin-chip">{item.asin}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {activeView === "table" && !showEmpty && (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>ASIN</th>
                        <th>Product</th>
                        <th>Brand</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>MRP</th>
                        <th>Unit Price</th>
                        <th>Rating</th>
                        <th>Reviews</th>
                        <th>Badges</th>
                        <th>Delivery</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredItems.map((item) => (
                        <tr key={`${item.asin}-${item.position}`}>
                          <td className="mono">{item.position}</td>
                          <td className="mono">{item.asin}</td>
                          <td className="table-title-cell">{item.title}</td>
                          <td>{item.brand}</td>
                          <td>{item.category}</td>
                          <td className="mono">{item.price}</td>
                          <td className="mono">{item.mrp || "—"}</td>
                          <td>{item.unit_price || "—"}</td>
                          <td>{item.stars > 0 ? `★ ${item.stars.toFixed(1)}` : "—"}</td>
                          <td className="mono">{item.total_reviews.toLocaleString("en-US")}</td>
                          <td>
                            <div className="badge-row">
                              {item.sponsored && <span className="tiny-badge b-best">Ad</span>}
                              {item.is_organic_food && <span className="tiny-badge b-organic">Organic</span>}
                              {item.is_prime && <span className="tiny-badge b-prime">Prime</span>}
                              {item.limited_time_deal && <span className="tiny-badge b-deal">Deal</span>}
                            </div>
                          </td>
                          <td>{item.delivery_slot}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeView === "filters" && (
                <div className="facets-layout">
                  {!response?.filtering ? (
                    <div className="empty-state">
                      <h3>Filters not included for type=&quot;{response?.type || resultType}&quot;</h3>
                      <p>Switch Result Type to &quot;all&quot; or &quot;filtering&quot; and run to inspect category, brand, and dietary facets.</p>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setResultType("filtering");
                          void executeExtraction({
                            ...payload,
                            type: "filtering",
                          });
                        }}
                      >
                        Switch to Filtering &amp; Run
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="facet-box">
                        <h3 className="facet-title">Categories</h3>
                        <div className="facet-list">
                          {response.filtering.categories.map((c) => {
                            const label = c.name || c.label || "Category";
                            return (
                              <button
                                key={label}
                                type="button"
                                className="facet-item"
                                onClick={() => {
                                  setClientCategory((prev) => (prev === label ? "" : label));
                                  setClientBrand("");
                                  setActiveView("cards");
                                  notify(`Filtered by category: ${label}`, "info");
                                }}
                              >
                                <span>{label}</span>
                                <span className="facet-count">{c.count}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="facet-box">
                        <h3 className="facet-title">Brands</h3>
                        <div className="facet-list">
                          {response.filtering.brands.map((b) => {
                            const label = b.name || b.label || "Brand";
                            return (
                              <button
                                key={label}
                                type="button"
                                className="facet-item"
                                onClick={() => {
                                  setClientBrand((prev) => (prev === label ? "" : label));
                                  setClientCategory("");
                                  setActiveView("cards");
                                  notify(`Filtered by brand: ${label}`, "info");
                                }}
                              >
                                <span>{label}</span>
                                <span className="facet-count">{b.count}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="facet-box">
                        <h3 className="facet-title">Dietary &amp; Deals</h3>
                        <div className="facet-list">
                          {response.filtering.dietary.map((d) => {
                            const label = d.label || d.name || "Option";
                            return (
                              <button
                                key={label}
                                type="button"
                                className="facet-item"
                                onClick={() => {
                                  setClientFlag(
                                    label === "Organic" ? "organic" : label === "Limited Time Deal" ? "deal" : "all"
                                  );
                                  setActiveView("cards");
                                }}
                              >
                                <span>{label}</span>
                                <span className="facet-count">{d.count}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeView === "json" && response && (
                <div className="code-frame">
                  <div className="code-frame-head">
                    <span className="mono">response.json ({response.source === "live" ? "Live Server" : "Local Demo"})</span>
                    <span className="code-meta">{jsonBytesLabel}</span>
                  </div>
                  <JsonViewer data={response.raw} />
                </div>
              )}

              {activeView === "request" && (
                <div className="code-frame">
                  <div className="code-frame-head">
                    <span className="mono">POST {endpoint}</span>
                    <span className="code-meta">
                      Header: X-API-Key: {apiKey ? maskApiKey(apiKey) : "gc-YOUR_API_KEY"}
                    </span>
                  </div>
                  <JsonViewer data={payload} />
                </div>
              )}

              {showEmpty && (
                <div className="empty-state">
                  <div className="empty-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                  </div>
                  <h3>No items match your active filter</h3>
                  <p>Clear the local filter search or badge selector to inspect all extracted groceries.</p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setClientFilterText("");
                      setClientFlag("all");
                      setClientCategory("");
                      setClientBrand("");
                    }}
                  >
                    Clear Result Filters
                  </button>
                </div>
              )}
            </div>

            {response?.pagination && (
              <div className="pagination-bar">
                <span>
                  Page {response.pagination.current_page} of {response.pagination.total_pages} (API max {response.pagination.max_page}) • {response.pagination.results_per_page} groceries on this page
                </span>
                <div className="page-buttons">
                  <button
                    type="button"
                    className="page-btn"
                    disabled={response.pagination.current_page <= 1 || isRunning}
                    onClick={() => handleGoToPage(response.pagination!.current_page - 1)}
                  >
                    Prev
                  </button>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`page-btn${num === response.pagination!.current_page ? " active" : ""}`}
                      disabled={isRunning}
                      onClick={() => handleGoToPage(num)}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="page-btn"
                    disabled={response.pagination.current_page >= response.pagination.total_pages || isRunning}
                    onClick={() => handleGoToPage(response.pagination!.current_page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* API Schema */}
        <section className="container section-block" id="api-docs" aria-labelledby="docsHeading">
          <div className="card docs-card">
            <div className="card-header">
              <div>
                <h2 id="docsHeading" className="card-title">Request Schema &amp; Regional Rules</h2>
                <p className="card-subtitle">
                  Mirrors GcrawlAI&apos;s <code className="mono">/api/v1/amazon-fresh</code> contract
                </p>
              </div>
              <span className="endpoint-chip">
                <span className="method-badge">POST</span>
                <span className="mono">https://gcrawlai.com/gc/api/v1/amazon-fresh</span>
              </span>
            </div>

            <div className="docs-grid">
              <div className="params-list">
                <div className="param-row">
                  <div className="param-meta">
                    <code className="mono param-name">query</code>
                    <span className="type-tag">string</span>
                    <span className="req-tag">Required</span>
                  </div>
                  <p className="param-desc">Grocery or daily essential search keyword (e.g. <code className="mono">&quot;milk&quot;</code>).</p>
                </div>
                <div className="param-row">
                  <div className="param-meta">
                    <code className="mono param-name">domain</code>
                    <span className="type-tag">string</span>
                    <span className="opt-tag">Default: amazon.com</span>
                  </div>
                  <p className="param-desc">
                    Supported stores: <code className="mono">amazon.com</code>, <code className="mono">amazon.co.uk</code>,{" "}
                    <code className="mono">amazon.co.jp</code>, <code className="mono">amazon.it</code>, <code className="mono">amazon.es</code>.
                  </p>
                </div>
                <div className="param-row">
                  <div className="param-meta">
                    <code className="mono param-name">type</code>
                    <span className="type-tag">string</span>
                    <span className="opt-tag">Default: all</span>
                  </div>
                  <p className="param-desc">
                    Result type filter: <code className="mono">all</code>, <code className="mono">filtering</code>,{" "}
                    <code className="mono">pagination</code>, <code className="mono">sorting</code>, or <code className="mono">spell_check</code>.
                  </p>
                </div>
                <div className="param-row">
                  <div className="param-meta">
                    <code className="mono param-name">delivery_zip</code>
                    <span className="type-tag">string</span>
                    <span className="req-tag">Required</span>
                  </div>
                  <p className="param-desc">Validated delivery ZIP / postal code for the selected regional Amazon Fresh store.</p>
                </div>
                <div className="param-row">
                  <div className="param-meta">
                    <code className="mono param-name">sort</code>
                    <span className="type-tag">string</span>
                    <span className="opt-tag">When type=&quot;sorting&quot;</span>
                  </div>
                  <p className="param-desc">
                    One of <code className="mono">relevanceblender</code>, <code className="mono">price-asc-rank</code>,{" "}
                    <code className="mono">price-desc-rank</code>, <code className="mono">review-rank</code>,{" "}
                    <code className="mono">date-desc-rank</code>, <code className="mono">exact-aware-popularity-rank</code>.
                  </p>
                </div>
                <div className="param-row">
                  <div className="param-meta">
                    <code className="mono param-name">page</code>
                    <span className="type-tag">integer</span>
                    <span className="req-tag">When type=&quot;pagination&quot;</span>
                  </div>
                  <p className="param-desc">Whole number from <code className="mono">1</code> to <code className="mono">{MAX_PAGE}</code> representing the Amazon Fresh search page.</p>
                </div>
              </div>

              <div className="zip-matrix-wrap">
                <h3 className="sub-heading">Supported Delivery ZIP Formats</h3>
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Store</th>
                      <th>Currency</th>
                      <th>Format</th>
                      <th>Example</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DOMAINS.map((d) => (
                      <tr key={d.domain}>
                        <td>
                          {d.flag} <code className="mono">{d.domain}</code>
                        </td>
                        <td>
                          {d.currency} ({d.symbol})
                        </td>
                        <td>{d.formatLabel}</td>
                        <td>
                          <code className="mono">{d.sampleZip}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Live Code Snippets */}
        <section className="container section-block" id="code-snippets" aria-labelledby="codeHeading">
          <div className="card code-card">
            <div className="results-toolbar">
              <div>
                <h2 id="codeHeading" className="card-title">Live Integration Snippets</h2>
                <p className="card-subtitle">Automatically synced with your parameters (uses placeholder key to prevent accidental leaks)</p>
              </div>

              <div className="view-tabs" role="tablist" aria-label="Snippet language">
                {(["curl", "python", "javascript", "node"] as SnippetLang[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    className={`tab-btn${activeLang === lang ? " active" : ""}`}
                    aria-selected={activeLang === lang}
                    onClick={() => setActiveLang(lang)}
                  >
                    {lang === "curl"
                      ? "cURL"
                      : lang === "python"
                        ? "Python"
                        : lang === "javascript"
                          ? "JavaScript"
                          : "Node.js"}
                  </button>
                ))}
              </div>

              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopySnippet}>
                Copy Snippet
              </button>
            </div>

            <div className="code-frame">
              <div className="code-frame-head">
                <span className="mono">{snippetInfo.filename}</span>
                <span className="code-meta">Replace gc-YOUR_API_KEY with your server-side secret</span>
              </div>
              <pre className="code-block mono" tabIndex={0}>
                {snippetInfo.code}
              </pre>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>
            <strong>GcrawlAI</strong> • Amazon Fresh Groceries Extractor (React + TypeScript + Vite)
          </span>
          <span>API key stays in tab memory only — never written to browser storage.</span>
        </div>
      </footer>

      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
