import { afterEach, describe, expect, it, vi } from 'vitest';
import { playFeedback, playUiSound, triggerHaptic } from './feedback';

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

  it('keeps development console logs for missing platform hooks', () => {
    stubAudio();
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    playFeedback('Great');
    triggerHaptic('warning');

    expect(log).toHaveBeenCalledWith('[Apps in Toss feedback stub] playFeedback:', 'Great');
    expect(log).toHaveBeenCalledWith('[Apps in Toss feedback stub] triggerHaptic:', 'warning');
  });
});
