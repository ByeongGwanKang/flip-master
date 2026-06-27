/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_TARGET?: 'local' | 'onestore' | 'apps-in-toss';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
