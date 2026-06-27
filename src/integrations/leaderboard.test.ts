import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DAILY_LEADERBOARD_SUBMISSIONS,
  getLeaderboardQuota,
  readHighScore,
  readLeaderboardEntries,
  submitScore,
  updateHighScore,
} from './leaderboard';

describe('leaderboard adapter', () => {
  afterEach(() => {
    delete window.FlipMasterLeaderboard;
    delete window.AppsInToss;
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
