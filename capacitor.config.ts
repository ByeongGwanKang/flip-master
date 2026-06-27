import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.flipmaster.game',
  appName: 'Flip Master',
  webDir: 'dist',
  android: {
    backgroundColor: '#10131f',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
