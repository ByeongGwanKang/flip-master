import { afterEach, describe, expect, it, vi } from 'vitest';

const appsInTossSdk = vi.hoisted(() => ({
  SafeAreaInsets: {
    get: vi.fn(() => ({ top: 0, right: 0, bottom: 0, left: 0 })),
    subscribe: vi.fn(() => vi.fn()),
  },
}));

vi.mock('@apps-in-toss/web-framework', () => appsInTossSdk);

describe('safe area adapter', () => {
  afterEach(() => {
    appsInTossSdk.SafeAreaInsets.get.mockReturnValue({ top: 0, right: 0, bottom: 0, left: 0 });
    appsInTossSdk.SafeAreaInsets.subscribe.mockReturnValue(vi.fn());
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('uses zero insets outside the Apps in Toss target', async () => {
    const { readSafeAreaInsets } = await import('./safeArea');

    expect(readSafeAreaInsets()).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(appsInTossSdk.SafeAreaInsets.get).not.toHaveBeenCalled();
  });

  it('reads and sanitizes Apps in Toss safe area insets', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    appsInTossSdk.SafeAreaInsets.get.mockReturnValue({ top: 44, right: -1, bottom: 34, left: Number.NaN });
    const { readSafeAreaInsets } = await import('./safeArea');

    expect(readSafeAreaInsets()).toEqual({ top: 44, right: 0, bottom: 34, left: 0 });
  });

  it('subscribes to Apps in Toss safe area changes', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    const cleanup = vi.fn();
    appsInTossSdk.SafeAreaInsets.subscribe.mockReturnValue(cleanup);
    const { subscribeSafeAreaInsets } = await import('./safeArea');
    const onChange = vi.fn();

    const unsubscribe = subscribeSafeAreaInsets(onChange);
    const [subscription] = appsInTossSdk.SafeAreaInsets.subscribe.mock.calls[0] as unknown as [
      { onEvent: (insets: { top: number; right: number; bottom: number; left: number }) => void },
    ];
    subscription.onEvent({ top: 10, right: 8, bottom: 6, left: 4 });
    unsubscribe();

    expect(onChange).toHaveBeenCalledWith({ top: 10, right: 8, bottom: 6, left: 4 });
    expect(cleanup).toHaveBeenCalledTimes(1);
  });
});
