import {
  FOODS,
  HANDLE_END,
  HANDLE_TIP_PADDING,
  ONBOARDING_ROUNDS,
  ONBOARDING_TARGET_ANGLES,
  PAN_BODY_RADIUS_X,
  PAN_HOME_LEFT_SHIFT,
  PAN_HOME_BOTTOM_OFFSET,
  PAN_SURFACE_Y,
  TARGET_ANGLES,
} from './constants';
import type { FoodBody, GestureSample, Order, PanBody } from './types';

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function createOrder(targetAngles: readonly number[] = TARGET_ANGLES): Order {
  const food = FOODS[Math.floor(Math.random() * FOODS.length)];
  const targetAngle = targetAngles[Math.floor(Math.random() * targetAngles.length)];
  return {
    food,
    targetAngle,
    seed: Date.now() + Math.random(),
  };
}

export function createRoundOrder(completedRounds: number): Order {
  return createOrder(completedRounds < ONBOARDING_ROUNDS ? ONBOARDING_TARGET_ANGLES : TARGET_ANGLES);
}

export function calculatePanHomeX(width: number) {
  const shiftedHome = width / 2 - PAN_HOME_LEFT_SHIFT;
  return clampPanX(width, shiftedHome);
}

export function clampPanX(width: number, x: number) {
  const minX = PAN_BODY_RADIUS_X + 8;
  const maxX = Math.max(minX, width - HANDLE_END.x - HANDLE_TIP_PADDING);
  return clamp(x, minX, maxX);
}

export function resetBodies(width: number, height: number): { pan: PanBody; food: FoodBody } {
  const panX = calculatePanHomeX(width);
  const panY = height - PAN_HOME_BOTTOM_OFFSET;
  return {
    pan: {
      x: panX,
      y: panY,
      targetX: panX,
      targetY: panY,
      vx: 0,
      vy: 0,
      previousVy: 0,
      accelY: 0,
      tilt: 0,
      holding: false,
      pointerX: panX + HANDLE_END.x,
      pointerY: panY + HANDLE_END.y,
      gripLocalX: HANDLE_END.x,
      gripLocalY: HANDLE_END.y,
      grip: 'miss',
      samples: [],
      gestureBonus: 0,
    },
    food: {
      state: 'onPan',
      x: panX,
      y: panY + PAN_SURFACE_Y,
      vx: 0,
      vy: 0,
      offset: 0,
      offsetVelocity: 0,
      airTime: 0,
      rotation: 0,
      angularVelocity: 0,
    },
  };
}

export function pushGestureSample(pan: PanBody, point: { x: number; y: number }) {
  const now = performance.now();
  pan.samples.push({ ...point, time: now });
  pan.samples = pan.samples.filter((sample) => now - sample.time <= 260).slice(-10);
}

export function calculateGestureBonus(samples: GestureSample[]) {
  if (samples.length < 4) {
    return 0;
  }

  const first = samples[0];
  const last = samples[samples.length - 1];
  const mid = samples[Math.max(1, Math.floor(samples.length * 0.45))];
  const recent = samples[Math.max(0, samples.length - 3)];
  const totalDx = last.x - first.x;
  const totalDy = last.y - first.y;
  const recentDx = last.x - recent.x;
  const recentDy = last.y - recent.y;
  const pulledDown = mid.y - first.y > 18;
  const finalSnapUp = recentDy < -22;
  const curvedSideways = Math.abs(totalDx) > 28 || Math.abs(recentDx) > 18;
  const reversedJ = pulledDown && finalSnapUp && curvedSideways;
  const diagonalSnap = finalSnapUp && Math.hypot(recentDx, recentDy) > 42;
  let bonus = 0;

  if (reversedJ) {
    bonus += 150;
  }
  if (diagonalSnap) {
    bonus += 70;
  }
  if (totalDy < -38) {
    bonus += 40;
  }

  return clamp(bonus, 0, 220);
}
