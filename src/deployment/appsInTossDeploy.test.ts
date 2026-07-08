import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const appsInTossIconUrl = 'https://static.toss.im/appsintoss/18577/840cc3eb-06a0-48a5-8cea-adf9ac6f9eff.png';

function readWorkspaceFile(path: string) {
  return readFileSync(resolve(root, path), 'utf8');
}

describe('Apps in Toss deployment configuration', () => {
  it('declares the Apps in Toss WebView framework dependency', () => {
    const packageJson = JSON.parse(readWorkspaceFile('package.json')) as {
      dependencies?: Record<string, string>;
      scripts?: Record<string, string>;
      overrides?: Record<string, string>;
    };

    expect(packageJson.dependencies).toMatchObject({
      '@apps-in-toss/bridge-core': expect.any(String),
      '@apps-in-toss/web-framework': expect.any(String),
    });
    expect(packageJson.scripts).toMatchObject({
      'build:apps-in-toss': 'tsc && vite build --mode apps-in-toss',
      'ait:build': 'ait build',
      'ait:deploy': 'ait deploy',
    });
    expect(packageJson.overrides).toMatchObject({
      '@babel/core': expect.stringMatching(/^[~^]?7\./),
      '@fastify/middie': '9.3.2',
      fastify: '5.8.5',
      'find-my-way': '9.6.0',
      'fast-uri': '3.1.2',
    });
  });

  it('defines the flip-master WebView runtime settings', () => {
    const config = readWorkspaceFile('granite.config.ts');

    expect(config).toContain("appName: 'flip-master'");
    expect(config).toContain("displayName: '플립 마스터'");
    expect(config).toContain("primaryColor: '#ef4444'");
    expect(config).toContain(`icon: '${appsInTossIconUrl}'`);
    expect(config).toContain('permissions: []');
    expect(config).toContain("dev: 'vite --host 127.0.0.1'");
    expect(config).toContain("build: 'vite build --mode apps-in-toss'");
    expect(config).toContain("type: 'game'");
    expect(config).toContain('pullToRefreshEnabled: false');
    expect(config).toContain("overScrollMode: 'never'");
    expect(config).toContain('allowsBackForwardNavigationGestures: false');
  });

  it('keeps Apps in Toss brand submission assets aligned with the config', () => {
    const config = readWorkspaceFile('granite.config.ts');
    const iconPath = resolve(root, 'store-assets/apps-in-toss/icons/flip-master-app-icon-square-600.png');

    expect(config).toContain("displayName: '플립 마스터'");
    expect(config).toContain(`icon: '${appsInTossIconUrl}'`);
    expect(existsSync(iconPath)).toBe(true);
  });

  it('implements game release checklist controls in the runtime', () => {
    const app = readWorkspaceFile('src/App.tsx');
    const appCss = readWorkspaceFile('src/App.css');
    const feedback = readWorkspaceFile('src/integrations/feedback.ts');
    const appLifecycle = readWorkspaceFile('src/integrations/appLifecycle.ts');

    expect(app).toContain('Flip Master를 종료할까요?');
    expect(app).toContain('종료하기');
    expect(app).toContain('사운드 ON');
    expect(app).toContain('visibilitychange');
    expect(feedback).toContain('SOUND_ENABLED_KEY');
    expect(feedback).toContain('pauseAllSounds');
    expect(appLifecycle).toContain("createAsyncBridge<[], void>('closeView')");
    expect(appLifecycle).toContain("'backEvent'");
    expect(appLifecycle).toContain("'homeEvent'");
    expect(appLifecycle).toContain("createAsyncBridge<[{ isEnabled: boolean }], void>('setIosSwipeGestureEnabled')");
    expect(appCss).toContain('clamp(16px, calc(var(--ait-safe-area-top) + 16px), 72px)');
    expect(appCss).not.toContain('--ait-native-nav-right');
    expect(appCss).not.toContain('overflow-wrap: anywhere');
  });

  it('uses relative asset paths inside Apps in Toss WebView bundles', () => {
    const viteConfig = readWorkspaceFile('vite.config.ts');

    expect(viteConfig).toContain("base: './'");
  });

  it('locks pinch zoom while keeping viewport-fit cover for safe areas', () => {
    const indexHtml = readWorkspaceFile('index.html');

    expect(indexHtml).toContain(
      'content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"',
    );
  });

  it('keeps generated Apps in Toss artifacts out of source control', () => {
    const gitignore = readWorkspaceFile('.gitignore');

    expect(gitignore).toContain('.granite');
    expect(gitignore).toContain('*.ait');
  });
});
