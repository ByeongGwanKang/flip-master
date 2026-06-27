import { afterEach, describe, expect, it, vi } from 'vitest';
import { playFeedback, triggerHaptic } from './feedback';

describe('feedback adapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses Apps in Toss sound and haptic hooks when they exist', () => {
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

    expect(playSound).toHaveBeenCalledWith('Perfect');
    expect(haptic).toHaveBeenCalledWith('success');
  });

  it('falls back to development console logs without requiring sound assets', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    playFeedback('Great');
    triggerHaptic('warning');

    expect(log).toHaveBeenCalledWith('[Apps in Toss feedback stub] playFeedback:', 'Great');
    expect(log).toHaveBeenCalledWith('[Apps in Toss feedback stub] triggerHaptic:', 'warning');
  });
});
