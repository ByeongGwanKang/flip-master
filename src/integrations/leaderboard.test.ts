import { afterEach, describe, expect, it, vi } from 'vitest';

const appsInTossSdk = vi.hoisted(() => ({
  isMinVersionSupported: vi.fn(() => false),
  openGameCenterLeaderboard: vi.fn(() => Promise.resolve()),
  submitGameCenterLeaderBoardScore: vi.fn(() => Promise.resolve({ statusCode: 'SUCCESS' })),
}));

vi.mock('@apps-in-toss/web-framework', () => appsInTossSdk);

import {
  DAILY_LEADERBOARD_SUBMISSIONS,
  getLeaderboardQuota,
  openLeaderboardView,
  readHighScore,
  readLeaderboardEntries,
  submitScore,
  updateHighScore,
} from './leaderboard';

describe('leaderboard adapter', () => {
  afterEach(() => {
    delete window.FlipMasterLeaderboard;
    delete window.AppsInToss;
    delete window.ReactNativeWebView;
    appsInTossSdk.isMinVersionSupported.mockReturnValue(false);
    appsInTossSdk.openGameCenterLeaderboard.mockResolvedValue(undefined);
    appsInTossSdk.submitGameCenterLeaderBoardScore.mockResolvedValue({ statusCode: 'SUCCESS' });
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('keeps lower scores from replacing the local high score', () => {
    localStorage.setItem('flip-master-high-score', '700');
    expect(updateHighScore(640)).toBe(700);
    expect(readHighScore()).toBe(700);
  });

  it('stores higher scores locally', () => {
    localStorage.setItem('flip-master-high-score', '700');
    expect(updateHighScore(820)).toBe(820);
    expect(readHighScore()).toBe(820);
  });

  it('submits scores through fallback and records local leaderboard entries', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    const result = await submitScore(1234);

    expect(result.ok).toBe(true);
    expect(log).toHaveBeenCalledWith('[Leaderboard fallback] submitScore:', 1234);
    expect(readLeaderboardEntries()[0]).toMatchObject({ score: 1234 });
    expect(getLeaderboardQuota()).toMatchObject({
      limit: DAILY_LEADERBOARD_SUBMISSIONS,
      remaining: DAILY_LEADERBOARD_SUBMISSIONS - 1,
    });
  });

  it('limits leaderboard submissions to three per day', async () => {
    await submitScore(100);
    await submitScore(200);
    await submitScore(300);

    const blocked = await submitScore(400);

    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toContain('오늘 리더보드 등록 가능 횟수');
    expect(getLeaderboardQuota()).toMatchObject({ limit: 3, remaining: 0 });
    expect(readLeaderboardEntries().map((entry) => entry.score)).toEqual([300, 200, 100]);
  });

  it('uses a platform leaderboard provider when one exists', async () => {
    const submit = vi.fn();
    window.FlipMasterLeaderboard = { submitScore: submit };

    await submitScore(777);

    expect(submit).toHaveBeenCalledWith(777);
  });

  it('submits scores through Apps in Toss Game Center when supported', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    vi.resetModules();
    appsInTossSdk.isMinVersionSupported.mockReturnValue(true);
    window.ReactNativeWebView = { postMessage: vi.fn() };
    const { submitScore } = await import('./leaderboard');

    const result = await submitScore(777);

    expect(result.ok).toBe(true);
    expect(appsInTossSdk.submitGameCenterLeaderBoardScore).toHaveBeenCalledWith({ score: '777' });
    expect(readLeaderboardEntries()[0]).toMatchObject({ score: 777 });
  });

  it('does not consume quota when Apps in Toss Game Center rejects the score', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    vi.resetModules();
    appsInTossSdk.isMinVersionSupported.mockReturnValue(true);
    appsInTossSdk.submitGameCenterLeaderBoardScore.mockResolvedValue({ statusCode: 'LEADERBOARD_NOT_FOUND' });
    window.ReactNativeWebView = { postMessage: vi.fn() };
    const { getLeaderboardQuota, readLeaderboardEntries, submitScore } = await import('./leaderboard');

    const result = await submitScore(777);

    expect(result.ok).toBe(false);
    expect(result.reason).toContain('리더보드가 아직 설정');
    expect(getLeaderboardQuota()).toMatchObject({ remaining: DAILY_LEADERBOARD_SUBMISSIONS });
    expect(readLeaderboardEntries()).toEqual([]);
  });

  it('opens the Apps in Toss Game Center leaderboard when supported', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'apps-in-toss');
    vi.resetModules();
    appsInTossSdk.isMinVersionSupported.mockReturnValue(true);
    window.ReactNativeWebView = { postMessage: vi.fn() };
    const { openLeaderboardView } = await import('./leaderboard');

    await expect(openLeaderboardView()).resolves.toEqual({ opened: true, fallback: false });
    expect(appsInTossSdk.openGameCenterLeaderboard).toHaveBeenCalledTimes(1);
  });

  it('falls back to the local leaderboard view when Game Center is unavailable', async () => {
    await expect(openLeaderboardView()).resolves.toEqual({ opened: false, fallback: true });
    expect(appsInTossSdk.openGameCenterLeaderboard).not.toHaveBeenCalled();
  });

  it('disables leaderboard submissions for the ONE store target', async () => {
    vi.stubEnv('VITE_APP_TARGET', 'onestore');
    vi.resetModules();
    const { getLeaderboardQuota, readLeaderboardEntries, submitScore } = await import('./leaderboard');

    const result = await submitScore(777);

    expect(result).toMatchObject({
      ok: false,
      reason: '이 빌드에서는 리더보드를 사용하지 않아요.',
      entries: [],
    });
    expect(getLeaderboardQuota()).toMatchObject({ limit: 0, remaining: 0 });
    expect(readLeaderboardEntries()).toEqual([]);
  });

  it('keeps gameplay safe when localStorage reads or writes fail', () => {
    const failingStorage = {
      getItem: vi.fn(() => {
        throw new Error('storage blocked');
      }),
      setItem: vi.fn(() => {
        throw new Error('storage blocked');
      }),
      removeItem: vi.fn(),
      clear: vi.fn(),
      key: vi.fn(),
      length: 0,
    };
    vi.stubGlobal('localStorage', failingStorage);

    expect(readHighScore()).toBe(0);
    expect(updateHighScore(500)).toBe(500);
    expect(getLeaderboardQuota().remaining).toBe(DAILY_LEADERBOARD_SUBMISSIONS);
  });
});
