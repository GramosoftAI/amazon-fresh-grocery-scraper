import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import CustomDropdown, { type DropdownOption } from "./components/CustomDropdown";
import JsonViewer from "./components/JsonViewer";
import {
  DEFAULT_API_ENDPOINT,
  DEV_PROXY_ENDPOINT,
  DOMAINS,
  MAX_PAGE,
  RESULT_TYPES,
  SORT_OPTIONS,
  getDomainMeta,
  getTypeMeta,
} from "./config/amazonFresh";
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
  // Manual API key state (kept strictly in React memory — never localStorage/sessionStorage)
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [endpoint, setEndpoint] = useState(DEFAULT_API_ENDPOINT);
  const [showEndpointDrawer, setShowEndpointDrawer] = useState(false);

  // Amazon Fresh extractor parameters
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<AmazonFreshDomain>("amazon.com");
  const [resultType, setResultType] = useState<AmazonFreshResultType>("all");
  const [deliveryZip, setDeliveryZip] = useState("");
  const [sort, setSort] = useState<AmazonFreshSort>("relevanceblender");
  const [pageInput, setPageInput] = useState("1");
  const [showErrors, setShowErrors] = useState(false);

  // Extraction state
  const [isRunning, setIsRunning] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isCorsError, setIsCorsError] = useState(false);
  const [response, setResponse] = useState<NormalizedFreshResponse | null>(null);
  const [activeView, setActiveView] = useState<OutputView>("cards");
  const [statusLabel, setStatusLabel] = useState("Idle");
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

  const keyCheck = useMemo(() => validateApiKey(apiKey), [apiKey]);
  const endpointCheck = useMemo(() => validateEndpointUrl(endpoint), [endpoint]);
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

  const curlSnippet = useMemo(() => {
    const targetUrl = endpoint.trim() || DEFAULT_API_ENDPOINT;
    const compact = JSON.stringify(payload);
    return [
      `curl -X POST "${targetUrl}" \\`,
      `  -H "X-API-Key: gc-YOUR_API_KEY" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '${compact.replace(/'/g, "'\\''")}'`,
    ].join("\n");
  }, [endpoint, payload]);

  const executeExtraction = useCallback(
    async (overridePayload?: AmazonFreshRequestPayload, overrideEndpoint?: string) => {
      const targetPayload = overridePayload || payload;
      const targetEndpoint = (overrideEndpoint ?? endpoint).trim();

      const kRes = validateApiKey(apiKey);
      const eRes = validateEndpointUrl(targetEndpoint);
      const qRes = validateQuery(targetPayload.query);
      const zRes = validateZip(targetPayload.delivery_zip, targetPayload.domain);
      const pRes =
        targetPayload.type === "pagination"
          ? validatePage(String(targetPayload.page ?? ""))
          : { valid: true };

      if (!kRes.valid || !eRes.valid || !qRes.valid || !zRes.valid || !pRes.valid) {
        setShowErrors(true);
        if (!eRes.valid) setShowEndpointDrawer(true);
        notify(
          !kRes.valid
            ? "Enter your GcrawlAI X-API-Key to extract."
            : "Please fix the highlighted input fields.",
          "error"
        );
        if (!kRes.valid) document.getElementById("apiKeyInput")?.focus();
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsRunning(true);
      setApiError(null);
      setIsCorsError(false);
      setStatusLabel("Extracting...");
      setStatusTone("running");

      try {
        const liveRes = await runLiveAmazonFreshExtraction({
          endpoint: targetEndpoint,
          apiKey,
          payload: targetPayload,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setResponse(liveRes);
        setClientCategory("");
        setClientBrand("");
        setStatusLabel(`${liveRes.status_code} OK • ${liveRes.scraping_time}`);
        setStatusTone("success");
        notify(`Extracted ${liveRes.items.length} items from ${liveRes.domain}.`, "success");
      } catch (err) {
        if (controller.signal.aborted) return;
        const networkBlocked = err instanceof Error && err.name === "TypeError";
        const message = networkBlocked
          ? "Network or CORS error calling the endpoint directly from the browser. Use the Vite Dev Proxy (/gc/api/v1/amazon-fresh) for local testing or route through a server-side BFF."
          : err instanceof Error
            ? err.message
            : "Extraction failed.";
        setApiError(message);
        setIsCorsError(networkBlocked);
        setStatusLabel("Error");
        setStatusTone("error");
        notify("Extraction failed. Check the error banner.", "error");
      } finally {
        if (!controller.signal.aborted) {
          setIsRunning(false);
        }
      }
    },
    [apiKey, endpoint, payload, notify]
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void executeExtraction();
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setQuery("");
    setDomain("amazon.com");
    setResultType("all");
    setDeliveryZip("");
    setSort("relevanceblender");
    setPageInput("1");
    setShowErrors(false);
    setApiError(null);
    setIsCorsError(false);
    setResponse(null);
    setClientFilterText("");
    setClientFlag("all");
    setClientSort("position");
    setClientCategory("");
    setClientBrand("");
    setStatusLabel("Idle");
    setStatusTone("idle");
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

  const showFilterBar = Boolean(response) && (activeView === "cards" || activeView === "table");
  const showNoFilterMatch = showFilterBar && filteredItems.length === 0 && (response?.items.length ?? 0) > 0;

  const handleGoToPage = (targetPage: number) => {
    const safePage = Math.max(1, Math.min(MAX_PAGE, targetPage));
    setResultType("pagination");
    setPageInput(String(safePage));
    void executeExtraction({
      query: query.trim(),
      domain,
      type: "pagination",
      delivery_zip: deliveryZip.trim(),
      page: safePage,
    });
  };

  const handleCopyJson = async () => {
    if (!response) return;
    const ok = await copyToClipboard(JSON.stringify(response.raw, null, 2));
    notify(ok ? "Copied JSON response." : "Copy failed.", ok ? "success" : "error");
  };

  const handleDownloadJson = () => {
    if (!response) return;
    downloadFile(
      `amazon_fresh_${sanitizeFilenameSegment(query)}.json`,
      JSON.stringify(response.raw, null, 2),
      "application/json"
    );
    notify("Downloaded JSON file.", "success");
  };

  const handleDownloadCsv = () => {
    if (!response) return;
    downloadFile(
      `amazon_fresh_${sanitizeFilenameSegment(query)}.csv`,
      buildCsv(filteredItems),
      "text/csv;charset=utf-8"
    );
    notify(`Exported ${filteredItems.length} rows to CSV.`, "success");
  };

  return (
    <main className="workspace">
      {/* Compact Title Row (no navbar header) */}
      <div className="title-row">
        <div className="title-left">
          <div className="title-badge-line">
            <span className="gcrawl-pill">GcrawlAI • Amazon Fresh</span>
            <span className="endpoint-pill mono">POST /api/v1/amazon-fresh</span>
          </div>
          <h1 className="page-title">Extract Amazon Fresh Groceries</h1>
          <p className="page-subtitle">
            Search live grocery listings by keyword, domain, result type, and delivery ZIP code.
          </p>
        </div>

        <div className={`key-status-pill${keyCheck.valid ? " ready" : ""}`}>
          <span className="key-status-dot" aria-hidden="true" />
          <span>{keyCheck.valid ? `Key Ready • ${maskApiKey(apiKey)}` : "API Key Required"}</span>
        </div>
      </div>

      {/* Unified Extractor Controls Card */}
      <section className="card controls-card" aria-label="Amazon Fresh extractor controls">
        {/* Integrated Manual API Key Strip */}
        <div className="api-strip">
          <div className="api-strip-row">
            <label htmlFor="apiKeyInput" className="api-strip-label">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="7.5" cy="15.5" r="4.5" />
                <path d="m21 2-9.6 9.6" />
                <path d="m15.5 7.5 3 3L22 7l-3-3" />
              </svg>
              <span>X-API-Key</span>
            </label>

            <div className="api-key-input-wrap">
              <input
                id="apiKeyInput"
                type={showKey ? "text" : "password"}
                autoComplete="off"
                spellCheck={false}
                placeholder="Paste your GcrawlAI API key (gc-...)"
                value={apiKey}
                className={showErrors && !keyCheck.valid ? "invalid" : undefined}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <button
                type="button"
                className="eye-btn"
                aria-label={showKey ? "Hide API key" : "Show API key"}
                onClick={() => setShowKey((prev) => !prev)}
              >
                {showKey ? "Hide" : "Show"}
              </button>
            </div>

            <div className="api-strip-actions">
              {apiKey && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setApiKey("");
                    setShowKey(false);
                    notify("API key cleared from memory.", "info");
                  }}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-expanded={showEndpointDrawer}
                onClick={() => setShowEndpointDrawer((prev) => !prev)}
              >
                {showEndpointDrawer ? "Hide Endpoint" : "Endpoint"}
              </button>
            </div>

            <span className="api-memory-note">Memory-only — cleared on refresh</span>
          </div>

          {showErrors && !keyCheck.valid && (
            <p className="field-error" role="alert">
              {keyCheck.message}
            </p>
          )}

          {showEndpointDrawer && (
            <div className="endpoint-drawer">
              <div className="endpoint-drawer-head">
                <label htmlFor="endpointInput" className="field-label">
                  API Endpoint URL (HTTPS or same-origin proxy path)
                </label>
                <div className="endpoint-quick-links">
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => setEndpoint(DEFAULT_API_ENDPOINT)}
                  >
                    Direct API
                  </button>
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => setEndpoint(DEV_PROXY_ENDPOINT)}
                  >
                    Vite Dev Proxy ({DEV_PROXY_ENDPOINT})
                  </button>
                </div>
              </div>
              <input
                id="endpointInput"
                type="text"
                autoComplete="off"
                spellCheck={false}
                className={`endpoint-input${showErrors && !endpointCheck.valid ? " invalid" : ""}`}
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder={DEFAULT_API_ENDPOINT}
              />
              {showErrors && !endpointCheck.valid ? (
                <p className="field-error" role="alert">
                  {endpointCheck.message}
                </p>
              ) : (
                <p className="field-hint">
                  Use <strong>Vite Dev Proxy</strong> if direct browser requests hit CORS locally.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Extractor Parameters Form */}
        <form className="extractor-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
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
                  placeholder="e.g. milk, fresh vegetables..."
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
                onChange={(val) => setDomain(val as AmazonFreshDomain)}
              />
              <p className="field-hint">
                {domainMeta.country} • {domainMeta.currency} ({domainMeta.symbol})
              </p>
            </div>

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

            <div className="field-group">
              <div className="label-row">
                <label htmlFor="zipInput" className="field-label">
                  Delivery Zipcode <span className="req">*</span>
                </label>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => setDeliveryZip(domainMeta.sampleZip)}
                >
                  Sample ({domainMeta.sampleZip})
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
                    Defaults to <code className="mono">Featured</code>.
                  </p>
                </div>
              )}

              {resultType === "pagination" && (
                <div className="field-group conditional-field">
                  <label htmlFor="pageInput" className="field-label">
                    Page Number <span className="req">*</span> <span className="opt">(1–{MAX_PAGE})</span>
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
                      placeholder={`1 (max ${MAX_PAGE})`}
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
                    <p className="field-hint">Whole number between 1 and {MAX_PAGE}.</p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="form-footer">
            <div className="payload-preview">
              <span className="payload-tag">BODY</span>
              <code className="mono payload-text">{JSON.stringify(payload)}</code>
            </div>

            <div className="form-buttons">
              <button type="button" className="btn btn-secondary" onClick={handleReset} disabled={isRunning}>
                Reset
              </button>
              <button type="submit" className="btn btn-primary" disabled={isRunning}>
                {isRunning ? (
                  <span className="spinner" aria-hidden="true" />
                ) : (
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polygon points="6 3 20 12 6 21 6 3" />
                  </svg>
                )}
                <span>{isRunning ? "Extracting..." : "Run Extractor"}</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Results Workspace Card */}
      <section className="card results-card" aria-label="Extraction output">
        <div className="results-toolbar">
          <div className="results-heading-wrap">
            <h2 className="section-title">Output</h2>
            <span className={`status-pill status-${statusTone}`}>{statusLabel}</span>
          </div>

          <div className="view-tabs" role="tablist" aria-label="Output views">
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
              JSON
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadCsv} disabled={!response}>
              CSV
            </button>
          </div>
        </div>

        {apiError && (
          <div className="error-banner" role="alert">
            <span>
              <strong>Request Error:</strong> {apiError}
            </span>
            <div className="error-actions">
              {isCorsError && endpoint !== DEV_PROXY_ENDPOINT && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setEndpoint(DEV_PROXY_ENDPOINT);
                    setShowEndpointDrawer(true);
                    void executeExtraction(undefined, DEV_PROXY_ENDPOINT);
                  }}
                >
                  Use Dev Proxy &amp; Retry
                </button>
              )}
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setApiError(null)}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {response && !isRunning && (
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
              <span className="kpi-label">Response Time</span>
              <span className="kpi-value">{response.scraping_time}</span>
            </div>
          </div>
        )}

        {response?.spell_check?.has_suggestion && response.spell_check.suggested_query && !isRunning && (
          <div className="spell-banner" role="status">
            <span>
              Did you mean <strong>&quot;{response.spell_check.suggested_query}&quot;</strong> instead of{" "}
              <code className="mono">&quot;{response.spell_check.original_query}&quot;</code>?
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                const suggested = response.spell_check!.suggested_query!;
                setQuery(suggested);
                void executeExtraction({ ...payload, query: suggested });
              }}
            >
              Search &quot;{response.spell_check.suggested_query}&quot;
            </button>
          </div>
        )}

        {showFilterBar && !isRunning && (
          <div className="results-filter-bar">
            <div className="filter-search-wrap">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                placeholder="Filter by title, brand, ASIN..."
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
              aria-label="Sort results"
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
          {isRunning && (
            <div className="skeleton-grid" aria-label="Loading extraction results">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="skeleton-card">
                  <div className="gcrawl-skeleton sk-img" />
                  <div className="gcrawl-skeleton sk-line-sm" />
                  <div className="gcrawl-skeleton sk-line-lg" />
                  <div className="gcrawl-skeleton sk-line-md" />
                  <div className="gcrawl-skeleton sk-price" />
                </div>
              ))}
            </div>
          )}

          {!isRunning && activeView === "request" && (
            <div className="code-frame">
              <div className="code-frame-head">
                <span className="mono">POST {endpoint}</span>
                <div className="error-actions">
                  <span className="code-meta">
                    X-API-Key: {apiKey ? maskApiKey(apiKey) : "gc-YOUR_API_KEY"}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      const ok = await copyToClipboard(curlSnippet);
                      notify(ok ? "Copied cURL command (with placeholder key)." : "Copy failed.", ok ? "success" : "error");
                    }}
                  >
                    Copy cURL
                  </button>
                </div>
              </div>
              <JsonViewer data={payload} />
            </div>
          )}

          {!isRunning && !response && activeView !== "request" && (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 10h14l-1.3 8.5a2 2 0 0 1-2 1.5H8.3a2 2 0 0 1-2-1.5L5 10Z" />
                  <path d="M9 10V7.5a3 3 0 0 1 6 0V10" />
                </svg>
              </div>
              <h3>Ready to extract Amazon Fresh data</h3>
              <p>
                Enter your GcrawlAI <code className="mono">X-API-Key</code>, search keyword, and valid regional delivery ZIP code above, then click <strong>Run Extractor</strong>.
              </p>
            </div>
          )}

          {!isRunning && response && activeView === "cards" && !showNoFilterMatch && (
            response.items.length === 0 ? (
              <div className="empty-state">
                <h3>No product items in this response</h3>
                <p>Switch to the <strong>JSON</strong> tab to inspect the full server response payload.</p>
              </div>
            ) : (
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
                        <svg className="img-placeholder" viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <rect x="3" y="3" width="18" height="18" rx="3" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <path d="m21 15-5-5L5 21" />
                        </svg>
                      )}
                    </div>

                    <div className="product-content">
                      {item.brand && <span className="product-brand">{item.brand}</span>}
                      <h3 className="product-title">{item.title}</h3>

                      <div className="badge-row">
                        {item.is_prime && <span className="tiny-badge b-prime">Prime</span>}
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

                      {item.unit_price && <div className="unit-price">{item.unit_price}</div>}

                      <div className="rating-row">
                        <span className="stars">{item.stars > 0 ? `★ ${item.stars.toFixed(1)}` : "—"}</span>
                        <span className="review-count">{item.total_reviews.toLocaleString("en-US")} reviews</span>
                      </div>

                      <div className="card-meta-foot">
                        <button
                          type="button"
                          className="asin-btn"
                          title="Copy ASIN"
                          onClick={async () => {
                            if (item.asin === "—") return;
                            const ok = await copyToClipboard(item.asin);
                            if (ok) notify(`Copied ASIN ${item.asin}`, "info");
                          }}
                        >
                          {item.asin}
                        </button>
                        {item.url && isSafeHttpUrl(item.url) && (
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="open-link">
                            View →
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
          )}

          {!isRunning && response && activeView === "table" && !showNoFilterMatch && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>ASIN</th>
                    <th>Product</th>
                    <th>Brand</th>
                    <th>Price</th>
                    <th>MRP</th>
                    <th>Unit Price</th>
                    <th>Rating</th>
                    <th>Reviews</th>
                    <th>Badges</th>
                    <th>Link</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr key={`${item.asin}-${item.position}`}>
                      <td className="mono">{item.position}</td>
                      <td className="mono">{item.asin}</td>
                      <td className="table-title-cell">{item.title}</td>
                      <td>{item.brand || "—"}</td>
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
                      <td>
                        {item.url && isSafeHttpUrl(item.url) ? (
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="open-link">
                            Open
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!isRunning && response && activeView === "filters" && (
            <div className="facets-layout">
              {!response.filtering ? (
                <div className="empty-state">
                  <h3>No facets returned for type=&quot;{response.type}&quot;</h3>
                  <p>Run with Result Type &quot;all&quot; or &quot;filtering&quot; to inspect available facets.</p>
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

          {!isRunning && response && activeView === "json" && (
            <div className="code-frame">
              <div className="code-frame-head">
                <span className="mono">response.json</span>
                <span className="code-meta">{jsonBytesLabel}</span>
              </div>
              <JsonViewer data={response.raw} />
            </div>
          )}

          {!isRunning && showNoFilterMatch && (
            <div className="empty-state">
              <h3>No items match your active filter</h3>
              <p>Clear your filter text or badge selection to view all extracted results.</p>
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
                Clear Filters
              </button>
            </div>
          )}
        </div>

        {!isRunning && response?.pagination && (
          <div className="pagination-bar">
            <span>
              Page {response.pagination.current_page} of {response.pagination.total_pages} •{" "}
              {response.pagination.results_per_page} items
            </span>
            <div className="page-buttons">
              <button
                type="button"
                className="page-btn"
                disabled={response.pagination.current_page <= 1}
                onClick={() => handleGoToPage(response.pagination!.current_page - 1)}
              >
                Prev
              </button>
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`page-btn${num === response.pagination!.current_page ? " active" : ""}`}
                  onClick={() => handleGoToPage(num)}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                className="page-btn"
                disabled={response.pagination.current_page >= response.pagination.total_pages}
                onClick={() => handleGoToPage(response.pagination!.current_page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.message}
          </div>
        ))}
      </div>
    </main>
  );
}
