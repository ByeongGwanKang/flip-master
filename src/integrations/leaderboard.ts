import {
  isMinVersionSupported,
  openGameCenterLeaderboard as openAppsInTossGameCenterLeaderboard,
  submitGameCenterLeaderBoardScore,
} from '@apps-in-toss/web-framework';
import { APP_TARGET, LEADERBOARD_ENABLED } from '../config/appTarget';
import { HIGH_SCORE_KEY } from '../game/constants';

export const LEADERBOARD_ENTRIES_KEY = 'flip-master-leaderboard-entries';
export const LEADERBOARD_QUOTA_KEY = 'flip-master-leaderboard-quota';
export const DAILY_LEADERBOARD_SUBMISSIONS = 3;
export const MAX_LOCAL_LEADERBOARD_ENTRIES = 20;

export type LeaderboardEntry = {
  id: string;
  score: number;
  submittedAt: string;
};

export type LeaderboardQuota = {
  date: string;
  used: number;
  limit: number;
  remaining: number;
};

type StoredQuota = {
  date: string;
  used: number;
};

type GenericLeaderboardProvider = {
  leaderboard?: {
    submitScore?: (score: number) => void | Promise<void>;
  };
};

type SubmitGameCenterStatus = 'SUCCESS' | 'LEADERBOARD_NOT_FOUND' | 'PROFILE_NOT_FOUND' | 'UNPARSABLE_SCORE';

declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage?: (message: string) => void;
    };
    AppsInToss?: GenericLeaderboardProvider;
    FlipMasterLeaderboard?: {
      submitScore?: (score: number) => void | Promise<void>;
    };
  }
}

const GAME_CENTER_MIN_VERSION = {
  android: '5.221.0',
  ios: '5.221.0',
} as const;

function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked in private or embedded browser contexts.
  }
}

function readStoredQuota(): StoredQuota {
  const date = todayKey();
  const stored = readJSON<StoredQuota | null>(LEADERBOARD_QUOTA_KEY, null);

  if (!stored || stored.date !== date) {
    return { date, used: 0 };
  }

  return {
    date,
    used: Math.max(0, Number(stored.used) || 0),
  };
}

function writeStoredQuota(quota: StoredQuota) {
  writeJSON(LEADERBOARD_QUOTA_KEY, quota);
}

function resolveSubmitProvider() {
  return window.FlipMasterLeaderboard?.submitScore ?? window.AppsInToss?.leaderboard?.submitScore;
}

function hasNativeBridge() {
  return typeof window.ReactNativeWebView?.postMessage === 'function';
}

function canUseAppsInTossGameCenter() {
  if (APP_TARGET !== 'apps-in-toss' || !hasNativeBridge()) {
    return false;
  }

  try {
    return isMinVersionSupported(GAME_CENTER_MIN_VERSION);
  } catch {
    return false;
  }
}

function formatGameCenterFailure(statusCode?: SubmitGameCenterStatus) {
  if (!statusCode) {
    return '토스앱 버전이 게임센터 리더보드를 지원하지 않아요.';
  }
  if (statusCode === 'LEADERBOARD_NOT_FOUND') {
    return '앱인토스 게임센터 리더보드가 아직 설정 또는 승인되지 않았어요. 콘솔에서 게임 카테고리와 리더보드 연결 상태를 확인해 주세요.';
  }
  if (statusCode === 'PROFILE_NOT_FOUND') {
    return '앱인토스 게임 프로필이 아직 준비되지 않았어요. 콘솔 게임센터 설정을 확인해 주세요.';
  }
  if (statusCode === 'UNPARSABLE_SCORE') {
    return '점수 형식이 올바르지 않아 리더보드에 등록하지 못했어요.';
  }
  return '앱인토스 게임센터 점수 등록에 실패했어요.';
}

async function submitAppsInTossGameCenterScore(score: number) {
  if (!canUseAppsInTossGameCenter()) {
    return { attempted: false, ok: false as const };
  }

  try {
    const result = await submitGameCenterLeaderBoardScore({ score: String(score) });
    return {
      attempted: true,
      ok: result?.statusCode === 'SUCCESS',
      statusCode: result?.statusCode as SubmitGameCenterStatus | undefined,
    };
  } catch (error) {
    console.warn('[Apps in Toss Game Center] submit failed:', error);
    return { attempted: true, ok: false as const };
  }
}

export async function openLeaderboardView() {
  if (!isLeaderboardEnabled()) {
    return { opened: false, fallback: true };
  }

  if (!canUseAppsInTossGameCenter()) {
    return { opened: false, fallback: true };
  }

  try {
    await openAppsInTossGameCenterLeaderboard();
    return { opened: true, fallback: false };
  } catch (error) {
    console.warn('[Apps in Toss Game Center] open failed:', error);
    return { opened: false, fallback: true };
  }
}

export function isLeaderboardEnabled() {
  return LEADERBOARD_ENABLED;
}

export function getLeaderboardQuota(): LeaderboardQuota {
  if (!isLeaderboardEnabled()) {
    return {
      date: todayKey(),
      used: 0,
      limit: 0,
      remaining: 0,
    };
  }

  const quota = readStoredQuota();
  const remaining = Math.max(0, DAILY_LEADERBOARD_SUBMISSIONS - quota.used);

  return {
    ...quota,
    limit: DAILY_LEADERBOARD_SUBMISSIONS,
    remaining,
  };
}

export function readLeaderboardEntries() {
  if (!isLeaderboardEnabled()) {
    return [];
  }

  return readJSON<LeaderboardEntry[]>(LEADERBOARD_ENTRIES_KEY, [])
    .filter((entry) => Number.isFinite(entry.score))
    .sort((a, b) => b.score - a.score || new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
    .slice(0, MAX_LOCAL_LEADERBOARD_ENTRIES);
}

export async function submitScore(score: number) {
  if (!isLeaderboardEnabled()) {
    return {
      ok: false,
      reason: '이 빌드에서는 리더보드를 사용하지 않아요.',
      quota: getLeaderboardQuota(),
      entries: [],
    };
  }

  const quota = getLeaderboardQuota();

  if (quota.remaining <= 0) {
    return {
      ok: false,
      reason: '오늘 리더보드 등록 가능 횟수를 모두 사용했어요.',
      quota,
      entries: readLeaderboardEntries(),
    };
  }

  const appsInTossSubmission = await submitAppsInTossGameCenterScore(score);
  if (appsInTossSubmission.attempted && !appsInTossSubmission.ok) {
    return {
      ok: false,
      reason: formatGameCenterFailure(appsInTossSubmission.statusCode),
      quota,
      entries: readLeaderboardEntries(),
    };
  }

  const providerSubmit = appsInTossSubmission.ok ? null : resolveSubmitProvider();
  if (providerSubmit) {
    await providerSubmit(score);
  } else if (!appsInTossSubmission.ok) {
    console.log('[Leaderboard fallback] submitScore:', score);
  }

  const submittedAt = new Date().toISOString();
  const entry: LeaderboardEntry = {
    id: `${submittedAt}-${Math.random().toString(36).slice(2, 8)}`,
    score,
    submittedAt,
  };
  const entries = [entry, ...readLeaderboardEntries()]
    .sort((a, b) => b.score - a.score || new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
    .slice(0, MAX_LOCAL_LEADERBOARD_ENTRIES);
  writeJSON(LEADERBOARD_ENTRIES_KEY, entries);

  const storedQuota = readStoredQuota();
  writeStoredQuota({
    ...storedQuota,
    used: storedQuota.used + 1,
  });

  return {
    ok: true,
    quota: getLeaderboardQuota(),
    entries,
  };
}

export function readHighScore() {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY) ?? 0);
  } catch {
    return 0;
  }
}

export function updateHighScore(score: number) {
  const next = Math.max(readHighScore(), score);
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(next));
  } catch {
    // Keep the in-memory score flow alive when storage is unavailable.
  }
  return next;
}
