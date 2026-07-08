import { afterEach, describe, expect, it, vi } from 'vitest';

const bridgeMock = vi.hoisted(() => ({
  calls: [] as Array<{ method: string; args: unknown[] }>,
  createAsyncBridge: vi.fn((method: string) => {
    return (...args: unknown[]) => {
      bridgeMock.calls.push({ method, args });
      return Promise.resolve();
    };
  }),
}));

const appsInTossSdk = vi.hoisted(() => ({
  graniteEvent: {
    addEventListener: vi.fn(() => vi.fn()),
  },
}));

vi.mock('@apps-in-toss/bridge-core', () => ({
  createAsyncBridge: bridgeMock.createAsyncBridge,
}));

vi.mock('@apps-in-toss/web-framework', () => appsInTossSdk);

describe('Apps in Toss app lifecycle adapter', () => {
  afterEach(() => {
    delete window.ReactNativeWebView;
    bridgeMock.calls.length = 0;
    appsInTossSdk.graniteEvent.addEventListener.mockReturnValue(vi.fn());
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('does not call native close outside the Apps in Toss target', async () => {
    const { closeAppView } = await import('./appLifecycle');

    await expect(closeAppView()).resolves.toBe(false);
    expect(bridgeMock.calls).toEqual([]);
  });

  it('calls closeView through the native bridge inside Apps in Toss', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    window.ReactNativeWebView = { postMessage: vi.fn() };
    const { closeAppView } = await import('./appLifecycle');

    await expect(closeAppView()).resolves.toBe(true);

    expect(bridgeMock.calls).toContainEqual({ method: 'closeView', args: [] });
  });

  it('disables iOS swipe-back gestures for the game WebView', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    window.ReactNativeWebView = { postMessage: vi.fn() };
    const { disableNativeBackGestures } = await import('./appLifecycle');

    await expect(disableNativeBackGestures()).resolves.toBe(true);

    expect(bridgeMock.calls).toContainEqual({
      method: 'setIosSwipeGestureEnabled',
      args: [{ isEnabled: false }],
    });
  });

  it('subscribes to native exit intent events and cleans them up', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    const cleanupBack = vi.fn();
    const cleanupHome = vi.fn();
    appsInTossSdk.graniteEvent.addEventListener.mockReturnValueOnce(cleanupBack).mockReturnValueOnce(cleanupHome);
    const { subscribeNativeExitIntent } = await import('./appLifecycle');
    const onExitIntent = vi.fn();

    const unsubscribe = subscribeNativeExitIntent(onExitIntent);
    const [eventName, subscription] = appsInTossSdk.graniteEvent.addEventListener.mock.calls[0] as unknown as [
      string,
      { onEvent: () => void },
    ];
    subscription.onEvent();
    unsubscribe();

    expect(eventName).toBe('backEvent');
    expect(onExitIntent).toHaveBeenCalledTimes(1);
    expect(cleanupBack).toHaveBeenCalledTimes(1);
    expect(cleanupHome).toHaveBeenCalledTimes(1);
  });
});
