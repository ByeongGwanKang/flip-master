import { describe, expect, it } from 'vitest';
import { FOODS } from './constants';
import { calculateGestureBonus, calculatePanHomeX, clampPanX, createRoundOrder } from './physics';

describe('physics tuning helpers', () => {
  it('gives launch bonus to 1 o clock, 11 o clock, and reversed-J gestures', () => {
    expect(
      calculateGestureBonus([
        { x: 220, y: 320, time: 0 },
        { x: 236, y: 300, time: 40 },
        { x: 252, y: 276, time: 80 },
        { x: 270, y: 238, time: 120 },
      ]),
    ).toBeGreaterThan(0);

    expect(
      calculateGestureBonus([
        { x: 220, y: 320, time: 0 },
        { x: 205, y: 300, time: 40 },
        { x: 190, y: 276, time: 80 },
        { x: 170, y: 238, time: 120 },
      ]),
    ).toBeGreaterThan(0);

    expect(
      calculateGestureBonus([
        { x: 220, y: 300, time: 0 },
        { x: 218, y: 326, time: 40 },
        { x: 238, y: 328, time: 80 },
        { x: 260, y: 290, time: 120 },
        { x: 274, y: 246, time: 160 },
      ]),
    ).toBeGreaterThanOrEqual(150);
  });

  it('keeps food spin sensitivity ordered by food weight', () => {
    const egg = FOODS.find((food) => food.id === 'egg')!;
    const pancake = FOODS.find((food) => food.id === 'pancake')!;
    const kimchi = FOODS.find((food) => food.id === 'kimchi')!;

    expect(egg.spinMultiplier).toBeGreaterThan(pancake.spinMultiplier);
    expect(pancake.spinMultiplier).toBeGreaterThan(kimchi.spinMultiplier);
  });

  it('keeps the first three rounds in onboarding targets before allowing 540 degrees', () => {
    const onboardingTargets = new Set([180, 360]);

    for (let round = 0; round < 3; round += 1) {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        expect(onboardingTargets.has(createRoundOrder(round).targetAngle)).toBe(true);
      }
    }

    const laterTargets = new Set<number>();
    for (let attempt = 0; attempt < 80; attempt += 1) {
      laterTargets.add(createRoundOrder(3).targetAngle);
    }

    expect(laterTargets.has(540)).toBe(true);
  });

  it('keeps the handle end visible on narrow mobile canvases', () => {
    const width = 390;
    const handleTipPadding = 24;
    const handleEndX = 168;
    const homeX = calculatePanHomeX(width);

    expect(homeX + handleEndX + handleTipPadding).toBeLessThanOrEqual(width);
    expect(clampPanX(width, width)).toBeLessThanOrEqual(width - handleEndX - handleTipPadding);
  });
});
