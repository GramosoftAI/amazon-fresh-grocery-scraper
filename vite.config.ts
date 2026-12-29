import { randomBytes } from "node:crypto";
import { defineConfig, type Plugin } from "vite";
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
          .replace(
            "style-src 'self'",
            `style-src 'self' 'nonce-${nonce}'`
          )
          .replace(
            "</head>",
            `  <meta property="csp-nonce" nonce="${nonce}" />\n</head>`
          );
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), viteDevCspNonce()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      // Optional local dev proxy to avoid browser CORS errors when testing live API mode.
      // TODO(security): In production, proxy through your own authenticated Backend-for-Frontend (BFF).
      "/gc": {
        target: "https://gcrawlai.com",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
});
