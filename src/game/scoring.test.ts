import { describe, expect, it } from 'vitest';
import { calculateScoreDelta, getLandingShakeLevel, judgeAngle, makeRoundResult, shortestAngleDifference } from './scoring';

describe('scoring', () => {
  it('uses shortest angle difference around target rotations', () => {
    expect(shortestAngleDifference(360, 365)).toBe(5);
    expect(shortestAngleDifference(540, 900)).toBe(0);
    expect(shortestAngleDifference(180, -180)).toBe(0);
  });

  it('judges angle bonus boundaries', () => {
    expect(judgeAngle(360, 369)).toEqual({ result: 'Perfect', bonusScore: 300 });
    expect(judgeAngle(360, 390)).toEqual({ result: 'Great', bonusScore: 100 });
    expect(judgeAngle(360, 420)).toEqual({ result: 'Good', bonusScore: 50 });
    expect(judgeAngle(360, 431)).toEqual({ result: 'Landed', bonusScore: 0 });
  });

  it('calculates score and combo updates for success and failure', () => {
    expect(calculateScoreDelta({ success: true, baseScore: 100, bonusScore: 100 }, 2)).toEqual({
      scoreDelta: 200,
      nextCombo: 3,
    });
    expect(calculateScoreDelta({ success: false, baseScore: 0, bonusScore: 0 }, 4)).toEqual({
      scoreDelta: 0,
      nextCombo: 0,
    });
  });

  it('marks failed rounds with no score and an explicit fail result', () => {
    const result = makeRoundResult(
      {
        food: {
          id: 'pancake',
          label: '팬케이크',
          weight: '표준',
          spinMultiplier: 1,
          liftMultiplier: 1,
          color: '#fff',
          accent: '#000',
        },
        targetAngle: 360,
        seed: 1,
      },
      {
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
        rotation: 370,
        state: 'failed',
        grip: 'miss',
        result: '-',
        reason: '',
      },
      false,
      '팬 밖으로 날아갔습니다.',
    );

    expect(result).toMatchObject({
      success: false,
      baseScore: 0,
      bonusScore: 0,
      result: 'Fail',
      reason: '팬 밖으로 날아갔습니다.',
    });
  });

  it('maps better judgements to stronger landing shake', () => {
    expect(getLandingShakeLevel('Perfect')).toBeGreaterThan(getLandingShakeLevel('Great'));
    expect(getLandingShakeLevel('Great')).toBeGreaterThan(getLandingShakeLevel('Good'));
    expect(getLandingShakeLevel('Good')).toBeGreaterThan(getLandingShakeLevel('Landed'));
    expect(getLandingShakeLevel('Fail')).toBeGreaterThan(getLandingShakeLevel('Landed'));
    expect(getLandingShakeLevel('-')).toBe(0);
  });
});
