/// <reference types="vite/client" />

/**
 * Vite environment variables type definitions
 */
interface ImportMetaEnv {
  readonly VITE_SITE_ORIGIN?: string;
  readonly VITE_OLD_ORIGIN?: string;
  readonly VITE_HANDOVER_LIVE?: string;
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
  readonly BASE_URL: string;
  readonly SSR: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
