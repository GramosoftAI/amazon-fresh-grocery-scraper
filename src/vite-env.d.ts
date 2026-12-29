/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AMAZON_FRESH_API_URL?: string;
  readonly VITE_GCRAWL_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
