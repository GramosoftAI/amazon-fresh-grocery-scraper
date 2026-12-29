import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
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
