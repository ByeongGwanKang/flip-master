import type { DebugInfo, Judgement, Order, RoundResult } from './types';

export function shortestAngleDifference(targetAngle: number, actualRotation: number) {
  const normalizedActual = ((actualRotation % 720) + 720) % 720;
  return Math.min(
    Math.abs(targetAngle - normalizedActual),
    Math.abs(targetAngle - (normalizedActual + 360)),
    Math.abs(targetAngle - (normalizedActual - 360)),
  );
}

export function judgeAngle(targetAngle: number, actualRotation: number): { result: Judgement; bonusScore: number } {
  const difference = shortestAngleDifference(targetAngle, actualRotation);

  if (difference <= 10) {
    return { result: 'Perfect', bonusScore: 300 };
  }
  if (difference <= 30) {
    return { result: 'Great', bonusScore: 100 };
  }
  if (difference <= 60) {
    return { result: 'Good', bonusScore: 50 };
  }
  return { result: 'Landed', bonusScore: 0 };
}

export function makeRoundResult(
  order: Order,
  debug: DebugInfo,
  success: boolean,
  reason: string,
): RoundResult {
  if (!success) {
    return {
      ...debug,
      success: false,
      baseScore: 0,
      bonusScore: 0,
      result: 'Fail',
      reason,
    };
  }

  const judgement = judgeAngle(order.targetAngle, Math.abs(debug.rotation));
  return {
    ...debug,
    success: true,
    baseScore: 100,
    bonusScore: judgement.bonusScore,
    result: judgement.result,
    reason,
  };
}

export function calculateScoreDelta(
  result: Pick<RoundResult, 'success' | 'baseScore' | 'bonusScore'>,
  currentCombo: number,
) {
  if (!result.success) {
    return { scoreDelta: 0, nextCombo: 0 };
  }

  return {
    scoreDelta: result.baseScore + result.bonusScore,
    nextCombo: currentCombo + 1,
  };
}

export function getLandingShakeLevel(result: Judgement) {
  switch (result) {
    case 'Perfect':
      return 4;
    case 'Great':
      return 3;
    case 'Good':
      return 2;
    case 'Fail':
      return 2;
    case 'Landed':
      return 1;
    default:
      return 0;
  }
}
