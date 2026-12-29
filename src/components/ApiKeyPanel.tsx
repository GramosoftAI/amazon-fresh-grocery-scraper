import { useState } from "react";
import { DEFAULT_API_ENDPOINT, DEV_PROXY_ENDPOINT } from "../config/amazonFresh";
import type { RunMode } from "../types/fresh";
import { maskApiKey, validateApiKey, validateEndpointUrl } from "../utils/validation";

interface ApiKeyPanelProps {
  mode: RunMode;
  apiKey: string;
  endpoint: string;
  onModeChange: (nextMode: RunMode) => void;
  onApplyApiKey: (key: string) => void;
  onClearApiKey: () => void;
  onEndpointChange: (endpoint: string) => void;
  onNotify: (message: string, kind: "success" | "error" | "info") => void;
}

export default function ApiKeyPanel({
  mode,
  apiKey,
  endpoint,
  onModeChange,
  onApplyApiKey,
  onClearApiKey,
  onEndpointChange,
  onNotify,
}: ApiKeyPanelProps) {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [endpointError, setEndpointError] = useState<string | null>(null);

  const hasSavedKey = apiKey.trim().length > 0;

  const handleApply = () => {
    const check = validateApiKey(draftKey);
    if (!check.valid) {
      setKeyError(check.message || "Invalid API Key.");
      onNotify(check.message || "Invalid API Key.", "error");
      return;
    }
    setKeyError(null);
    onApplyApiKey(draftKey.trim());
    onModeChange("live");
    onNotify("API key applied in memory for this session. Live API Mode enabled.", "success");
  };

  const handleClear = () => {
    setDraftKey("");
    setKeyError(null);
    setShowKey(false);
    onClearApiKey();
    onModeChange("demo");
    onNotify("API key cleared from memory. Switched to Demo Mode.", "info");
  };

  const handleEndpointBlur = () => {
    const check = validateEndpointUrl(endpoint);
    setEndpointError(check.valid ? null : check.message || "Invalid endpoint URL.");
  };

  return (
    <section className="container section-block" id="api-key-setup" aria-labelledby="apiKeyHeading">
      <div className="card api-key-card">
        <div className="card-header api-key-header">
          <div className="api-key-title-wrap">
            <div className="api-key-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="7.5" cy="15.5" r="4.5" />
                <path d="m21 2-9.6 9.6" />
                <path d="m15.5 7.5 3 3L22 7l-3-3" />
              </svg>
            </div>
            <div>
              <h2 id="apiKeyHeading" className="card-title">API Key &amp; Execution Mode</h2>
              <p className="card-subtitle">
                Enter your GcrawlAI <code className="mono">X-API-Key</code> manually for live extraction, or explore in Demo Mode.
              </p>
            </div>
          </div>

          <div className="mode-switch" role="group" aria-label="Execution mode">
            <button
              type="button"
              className={`mode-btn${mode === "demo" ? " active demo" : ""}`}
              onClick={() => onModeChange("demo")}
              aria-pressed={mode === "demo"}
            >
              Demo Mode
            </button>
            <button
              type="button"
              className={`mode-btn${mode === "live" ? " active live" : ""}`}
              onClick={() => {
                onModeChange("live");
                if (!hasSavedKey) {
                  onNotify("Enter and apply your GcrawlAI API Key to run live requests.", "info");
                }
              }}
              aria-pressed={mode === "live"}
            >
              Live API Mode
            </button>
          </div>
        </div>

        <div className="api-key-body">
          <div className="api-key-grid">
            <div className="field-group api-key-input-col">
              <div className="label-row">
                <label htmlFor="apiKeyInput" className="field-label">
                  GcrawlAI API Key (<code className="mono">X-API-Key</code>){mode === "live" && <span className="req"> *</span>}
                </label>
                {hasSavedKey && (
                  <span className="key-active-badge" title="Key stored in memory only">
                    <span className="key-active-dot" aria-hidden="true" />
                    Active: <code className="mono">{maskApiKey(apiKey)}</code>
                  </span>
                )}
              </div>

              <div className="input-wrap api-key-wrap">
                <input
                  id="apiKeyInput"
                  type={showKey ? "text" : "password"}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Paste your gc-... API key manually"
                  value={draftKey}
                  className={keyError ? "mono invalid" : "mono"}
                  onChange={(e) => {
                    setDraftKey(e.target.value);
                    if (keyError) setKeyError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApply();
                    }
                  }}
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

              {keyError && (
                <p className="field-error" role="alert">
                  {keyError}
                </p>
              )}
            </div>

            <div className="api-key-actions">
              <button type="button" className="btn btn-primary" onClick={handleApply}>
                Apply Key &amp; Use Live
              </button>
              {hasSavedKey || draftKey ? (
                <button type="button" className="btn btn-secondary" onClick={handleClear}>
                  Clear Key
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowAdvanced((prev) => !prev)}
                aria-expanded={showAdvanced}
              >
                {showAdvanced ? "Hide Endpoint" : "Endpoint"}
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="advanced-endpoint-box">
              <div className="label-row">
                <label htmlFor="endpointInput" className="field-label">
                  Target Endpoint URL (HTTPS or same-origin proxy path)
                </label>
                <div className="endpoint-quick-links">
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => {
                      onEndpointChange(DEFAULT_API_ENDPOINT);
                      setEndpointError(null);
                    }}
                  >
                    Direct API
                  </button>
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => {
                      onEndpointChange(DEV_PROXY_ENDPOINT);
                      setEndpointError(null);
                    }}
                  >
                    Vite Dev Proxy ({DEV_PROXY_ENDPOINT})
                  </button>
                </div>
              </div>
              <div className="input-wrap">
                <input
                  id="endpointInput"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  className={endpointError ? "mono invalid" : "mono"}
                  value={endpoint}
                  onChange={(e) => {
                    onEndpointChange(e.target.value);
                    if (endpointError) setEndpointError(null);
                  }}
                  onBlur={handleEndpointBlur}
                  placeholder="https://gcrawlai.com/gc/api/v1/amazon-fresh"
                />
              </div>
              {endpointError ? (
                <p className="field-error" role="alert">
                  {endpointError}
                </p>
              ) : (
                <p className="field-hint">
                  If the browser blocks a direct request due to CORS during local dev, click{" "}
                  <strong>Vite Dev Proxy</strong> above to route through <code className="mono">vite.config.ts</code>.
                </p>
              )}
            </div>
          )}

          <p className="security-note">
            <strong>Session-only security:</strong> Your API key is kept strictly in React memory for this browser tab — never saved to{" "}
            <code className="mono">localStorage</code>, <code className="mono">sessionStorage</code>, cookies, or console logs. Reloading the page clears it.
          </p>
        </div>
      </div>
    </section>
  );
}
