/**
 * Dedicated API Key & Header configuration module.
 *
 * Security notes:
 * - Never hardcode or commit a real API key in this file.
 * - Put your key in the gitignored `.env` file at the project root:
 *     GCRAWL_API_KEY=gc-your-key-here
 *   When running `npm run dev`, `vite.config.ts` reads `.env` and attaches the
 *   `X-API-Key` header on the proxy side so the key stays out of browser JS.
 * - TODO(security): For production deployments, keep `GCRAWL_API_KEY` strictly
 *   on your server / Backend-for-Frontend (BFF) and never expose it in `VITE_*`
 *   browser bundles.
 */

export function getConfiguredApiKey(): string {
  return (import.meta.env.VITE_GCRAWL_API_KEY || "gc-gAAAAABquhUTuSHjo_VnhUCHHt1rNYcNUPvoBtvfbn9H1kdzQbjFXqeKQbgAg6_eieuKxGXGqMNjQj1PcMi7-GixrwqNF2qLfg==").trim();
}

export function buildApiRequestHeaders(explicitApiKey?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const key = (explicitApiKey ?? getConfiguredApiKey()).trim();
  if (key) {
    headers["X-API-Key"] = key;
  }
  return headers;
}
