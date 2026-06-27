import { LEADERBOARD_ENABLED } from '../config/appTarget';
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

declare global {
  interface Window {
    AppsInToss?: GenericLeaderboardProvider;
    FlipMasterLeaderboard?: {
      submitScore?: (score: number) => void | Promise<void>;
    };
  }
}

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

  const providerSubmit = resolveSubmitProvider();
  if (providerSubmit) {
    await providerSubmit(score);
  } else {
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
