import type { DebugInfo, Food } from './types';

export const GAME_SECONDS = 30;
export const TARGET_ANGLES = [180, 360, 540] as const;
export const ONBOARDING_TARGET_ANGLES = [180, 360] as const;
export const ONBOARDING_ROUNDS = 3;
export const HIGH_SCORE_KEY = 'flip-master-high-score';

export const FOODS: Food[] = [
  {
    id: 'egg',
    label: '계란후라이',
    weight: '가벼움',
    spinMultiplier: 1.75,
    liftMultiplier: 1.1,
    color: '#fff7c2',
    accent: '#f6a313',
  },
  {
    id: 'pancake',
    label: '팬케이크',
    weight: '표준',
    spinMultiplier: 1.35,
    liftMultiplier: 1,
    color: '#d99d51',
    accent: '#8f5529',
  },
  {
    id: 'kimchi',
    label: '김치전',
    weight: '무거움',
    spinMultiplier: 1,
    liftMultiplier: 0.86,
    color: '#c94f36',
    accent: '#6f8a34',
  },
];

export const EMPTY_DEBUG: DebugInfo = {
  panVX: 0,
  panVY: 0,
  panAccelY: 0,
  panTilt: 0,
  foodVX: 0,
  foodVY: 0,
  foodOffset: 0,
  contactSlip: 0,
  angularVelocity: 0,
  launchImpulse: 0,
  rotation: 0,
  state: 'onPan',
  grip: 'miss',
  result: '-',
  reason: '팬 손잡이를 잡고 U자로 튕겨보세요.',
};

export const HANDLE_START = { x: 58, y: 14 };
export const HANDLE_END = { x: 168, y: 42 };
export const HANDLE_TIP_PADDING = 24;
export const PAN_BODY_RADIUS_X = 88;
export const PAN_HOME_LEFT_SHIFT = 32;
export const PAN_HOME_BOTTOM_OFFSET = 122;
export const PAN_SURFACE_Y = -46;
