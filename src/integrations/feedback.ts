import type { Judgement } from '../game/types';
import buttonSoundUrl from '../assets/sounds/button.wav';
import comboSoundUrl from '../assets/sounds/combo.wav';
import failSoundUrl from '../assets/sounds/fail.wav';
import gameOverSoundUrl from '../assets/sounds/game-over.wav';
import goodSoundUrl from '../assets/sounds/good.wav';
import greatSoundUrl from '../assets/sounds/great.wav';
import landedSoundUrl from '../assets/sounds/landed.wav';
import perfectSoundUrl from '../assets/sounds/perfect.wav';
import startSoundUrl from '../assets/sounds/start.wav';

export type FeedbackKind = Exclude<Judgement, '-'>;
export type HapticKind = 'success' | 'warning' | 'selection';
export type UiSoundKind = 'start' | 'button' | 'combo' | 'gameOver';
type SoundKind = FeedbackKind | UiSoundKind;

type AppsInTossFeedback = {
  feedback?: {
    playSound?: (kind: FeedbackKind) => void | Promise<void>;
    triggerHaptic?: (kind: HapticKind) => void | Promise<void>;
  };
};

const SOUND_SOURCES: Record<SoundKind, string> = {
  start: startSoundUrl,
  button: buttonSoundUrl,
  combo: comboSoundUrl,
  gameOver: gameOverSoundUrl,
  Perfect: perfectSoundUrl,
  Great: greatSoundUrl,
  Good: goodSoundUrl,
  Landed: landedSoundUrl,
  Fail: failSoundUrl,
};

const VOLUMES: Record<SoundKind, number> = {
  start: 0.55,
  button: 0.34,
  combo: 0.48,
  gameOver: 0.5,
  Perfect: 0.72,
  Great: 0.62,
  Good: 0.52,
  Landed: 0.48,
  Fail: 0.58,
};

const audioCache = new Map<SoundKind, HTMLAudioElement>();
export const SOUND_ENABLED_KEY = 'flip-master-sound-enabled';

export function isSoundEnabled() {
  try {
    return localStorage.getItem(SOUND_ENABLED_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean) {
  try {
    localStorage.setItem(SOUND_ENABLED_KEY, String(enabled));
  } catch {
    // Storage can be unavailable in embedded or private WebViews.
  }

  if (!enabled) {
    pauseAllSounds();
  }
}

function getAudio(kind: SoundKind) {
  if (typeof Audio === 'undefined') {
    return null;
  }

  const cached = audioCache.get(kind);
  if (cached) {
    return cached;
  }

  const audio = new Audio(SOUND_SOURCES[kind]);
  audio.preload = 'auto';
  audio.volume = VOLUMES[kind];
  audioCache.set(kind, audio);
  return audio;
}

function playLocalSound(kind: SoundKind) {
  if (!isSoundEnabled()) {
    return;
  }

  const audio = getAudio(kind);
  if (!audio) {
    return;
  }

  try {
    audio.pause();
    audio.currentTime = 0;
    const playResult = audio.play();

    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {
        // Mobile browsers can reject playback until the first trusted gesture.
      });
    }
  } catch {
    // Sound should never interrupt gameplay in embedded or restricted WebViews.
  }
}

export function pauseAllSounds() {
  audioCache.forEach((audio) => {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Stopping sound must not interrupt gameplay or page lifecycle handling.
    }
  });
}

export function playFeedback(kind: FeedbackKind) {
  const sdkPlaySound = (window as Window & { AppsInToss?: AppsInTossFeedback }).AppsInToss?.feedback?.playSound;
  const soundEnabled = isSoundEnabled();
  playLocalSound(kind);

  if (soundEnabled && sdkPlaySound) {
    return sdkPlaySound(kind);
  }

  if (import.meta.env.DEV) {
    console.log('[Apps in Toss feedback stub] playFeedback:', kind);
  }
}

export function playUiSound(kind: UiSoundKind) {
  playLocalSound(kind);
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
