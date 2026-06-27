export type AppTarget = 'local' | 'onestore' | 'apps-in-toss';

const rawAppTarget = import.meta.env.VITE_APP_TARGET;

export const APP_TARGET: AppTarget =
  rawAppTarget === 'onestore' || rawAppTarget === 'apps-in-toss' || rawAppTarget === 'local' ? rawAppTarget : 'local';

export const LEADERBOARD_ENABLED = APP_TARGET !== 'onestore';

export const platformFeatures = {
  leaderboard: LEADERBOARD_ENABLED,
};
