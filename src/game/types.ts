export type FoodId = 'egg' | 'pancake' | 'kimchi';
export type GamePhase = 'ready' | 'playing' | 'gameOver';
export type FoodMotionState = 'onPan' | 'airborne' | 'landed' | 'failed';
export type Judgement = 'Perfect' | 'Great' | 'Good' | 'Landed' | 'Fail' | '-';
export type GripState = 'handle' | 'body' | 'miss';

export type Food = {
  id: FoodId;
  label: string;
  weight: '가벼움' | '표준' | '무거움';
  spinMultiplier: number;
  liftMultiplier: number;
  color: string;
  accent: string;
};

export type Order = {
  food: Food;
  targetAngle: number;
  seed: number;
};

export type DebugInfo = {
  panVX: number;
  panVY: number;
  panAccelY: number;
  panTilt: number;
  foodVX: number;
  foodVY: number;
  foodOffset: number;
  contactSlip: number;
  angularVelocity: number;
  launchImpulse: number;
  rotation: number;
  state: FoodMotionState;
  grip: GripState;
  result: Judgement;
  reason: string;
};

export type RoundResult = DebugInfo & {
  success: boolean;
  baseScore: number;
  bonusScore: number;
};

export type PanBody = {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  previousVy: number;
  accelY: number;
  tilt: number;
  holding: boolean;
  pointerX: number;
  pointerY: number;
  gripLocalX: number;
  gripLocalY: number;
  grip: GripState;
  samples: GestureSample[];
  gestureBonus: number;
};

export type FoodBody = {
  state: FoodMotionState;
  x: number;
  y: number;
  vx: number;
  vy: number;
  offset: number;
  offsetVelocity: number;
  airTime: number;
  rotation: number;
  angularVelocity: number;
};

export type GestureSample = {
  x: number;
  y: number;
  time: number;
};
