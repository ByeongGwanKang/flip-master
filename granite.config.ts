import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'flip-master',
  brand: {
    displayName: '플립 마스터',
    primaryColor: '#ef4444',
    icon: 'https://static.toss.im/appsintoss/18577/840cc3eb-06a0-48a5-8cea-adf9ac6f9eff.png',
  },
  permissions: [],
  web: {
    host: '127.0.0.1',
    port: 5173,
    commands: {
      dev: 'vite --host 127.0.0.1',
      build: 'vite build --mode apps-in-toss',
    },
  },
  webViewProps: {
    type: 'game',
    bounces: false,
    pullToRefreshEnabled: false,
    overScrollMode: 'never',
    allowsBackForwardNavigationGestures: false,
    mediaPlaybackRequiresUserAction: true,
  },
  outdir: 'dist',
});
