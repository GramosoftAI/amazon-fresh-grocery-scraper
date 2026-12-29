import { randomBytes } from "node:crypto";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Dev-only CSP nonce plugin for Vite HMR style injection.
 * Keeps strict `style-src 'self'` in production builds (no `'unsafe-inline'`).
 */
function viteDevCspNonce(): Plugin {
  const nonce = randomBytes(16).toString("base64");
  return {
    name: "vite-dev-csp-nonce",
    apply: "serve",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html
          .replace("style-src 'self'", `style-src 'self' 'nonce-${nonce}'`)
          .replace("</head>", `  <meta property="csp-nonce" nonce="${nonce}" />\n</head>`);
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const serverApiKey = (env.GCRAWL_API_KEY || env.VITE_GCRAWL_API_KEY || "").trim();

  return {
    plugins: [react(), viteDevCspNonce()],
    server: {
      host: "127.0.0.1",
      port: 5173,
      proxy: {
        // Reads GCRAWL_API_KEY from `.env` and attaches `X-API-Key` server-side
        // so your key is passed in the header on every request without entering browser JS.
        // TODO(security): In production, use an authenticated Backend-for-Frontend (BFF).
        "/gc": {
          target: "https://gcrawlai.com",
          changeOrigin: true,
          secure: true,
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq, req) => {
              if (serverApiKey && !req.headers["x-api-key"]) {
                proxyReq.setHeader("X-API-Key", serverApiKey);
              }
            });
          },
        },
      },
    },
    preview: {
      host: "127.0.0.1",
      port: 4173,
    },
  };
});
