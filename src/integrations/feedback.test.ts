import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSoundEnabled, pauseAllSounds, playFeedback, playUiSound, setSoundEnabled, triggerHaptic } from './feedback';

describe('feedback adapter', () => {
  const play = vi.fn(() => Promise.resolve());
  const pause = vi.fn();

  function stubAudio() {
    play.mockClear();
    pause.mockClear();
    vi.stubGlobal(
      'Audio',
      vi.fn(function AudioMock() {
        return {
          play,
          pause,
          preload: '',
          volume: 1,
          currentTime: 0,
        };
      }),
    );
  }

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses Apps in Toss sound and haptic hooks when they exist', () => {
    stubAudio();
    const playSound = vi.fn();
    const haptic = vi.fn();
    vi.stubGlobal('window', {
      AppsInToss: {
        feedback: {
          playSound,
          triggerHaptic: haptic,
        },
      },
    });

    playFeedback('Perfect');
    triggerHaptic('success');

    expect(play).toHaveBeenCalled();
    expect(playSound).toHaveBeenCalledWith('Perfect');
    expect(haptic).toHaveBeenCalledWith('success');
  });

  it('plays bundled feedback sound assets without requiring an SDK', () => {
    stubAudio();

    playFeedback('Great');

    expect(play).toHaveBeenCalledTimes(1);
  });

  it('plays bundled UI sounds for user gestures', () => {
    stubAudio();

    playUiSound('start');
    playUiSound('button');
    playUiSound('combo');
    playUiSound('gameOver');

    expect(play).toHaveBeenCalledTimes(4);
  });

  it('lets users mute all sound playback', () => {
    stubAudio();
    const playSound = vi.fn();
    vi.stubGlobal('window', {
      AppsInToss: {
        feedback: {
          playSound,
        },
      },
    });

    setSoundEnabled(false);
    playUiSound('start');
    playFeedback('Perfect');

    expect(isSoundEnabled()).toBe(false);
    expect(play).not.toHaveBeenCalled();
    expect(playSound).not.toHaveBeenCalled();
  });

  it('pauses cached sounds for backgrounding and page transitions', () => {
    stubAudio();

    playUiSound('button');
    pause.mockClear();
    pauseAllSounds();

    expect(pause).toHaveBeenCalled();
  });

  it('keeps development console logs for missing platform hooks', () => {
    stubAudio();
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    playFeedback('Great');
    triggerHaptic('warning');

    expect(log).toHaveBeenCalledWith('[Apps in Toss feedback stub] playFeedback:', 'Great');
    expect(log).toHaveBeenCalledWith('[Apps in Toss feedback stub] triggerHaptic:', 'warning');
  });
});
