import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'flip-master',
  brand: {
    displayName: 'Flip Master',
    primaryColor: '#ef4444',
    icon: 'flip-master',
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
    type: 'partner',
    bounces: false,
    pullToRefreshEnabled: false,
    overScrollMode: 'never',
    allowsBackForwardNavigationGestures: false,
    mediaPlaybackRequiresUserAction: true,
  },
  outdir: 'dist',
});
