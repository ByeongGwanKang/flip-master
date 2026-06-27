import type { Judgement } from '../game/types';

export type FeedbackKind = Exclude<Judgement, '-'>;
export type HapticKind = 'success' | 'warning' | 'selection';

type AppsInTossFeedback = {
  feedback?: {
    playSound?: (kind: FeedbackKind) => void | Promise<void>;
    triggerHaptic?: (kind: HapticKind) => void | Promise<void>;
  };
};

export function playFeedback(kind: FeedbackKind) {
  const sdkPlaySound = (window as Window & { AppsInToss?: AppsInTossFeedback }).AppsInToss?.feedback?.playSound;

  if (sdkPlaySound) {
    return sdkPlaySound(kind);
  }

  if (import.meta.env.DEV) {
    console.log('[Apps in Toss feedback stub] playFeedback:', kind);
  }
}

export function triggerHaptic(kind: HapticKind) {
  const sdkTriggerHaptic = (window as Window & { AppsInToss?: AppsInTossFeedback }).AppsInToss?.feedback?.triggerHaptic;

  if (sdkTriggerHaptic) {
    return sdkTriggerHaptic(kind);
  }

  if (import.meta.env.DEV) {
    console.log('[Apps in Toss feedback stub] triggerHaptic:', kind);
  }
}
