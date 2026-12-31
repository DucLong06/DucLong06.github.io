/** frame-watch.ts — notices when frames stay slow. */
const SLOW_FRAME = 1 / 28;  // below 30 fps, which power saving modes cap browsers to

export type FrameVerdict = 'ok' | 'reduce' | 'stop';

/**
 * Feed `measure` every frame's real duration in seconds. It says 'reduce' once,
 * then 'stop'. Pass `nothingToDrop` to go straight to 'stop'; `slowFrame` is the
 * longest frame, in seconds, that still counts as fast.
 */
export function createFrameWatch(nothingToDrop = false, slowFrame = SLOW_FRAME): { measure(seconds: number): FrameVerdict } {
  let reduced = nothingToDrop;
  let slow = 0;
  let measured = 0;
  return {
    measure(seconds) {
      // Long gaps are a hidden tab, not a slow machine.
      if (++measured > 30 && seconds < 0.5) slow = slow * 0.97 + (seconds > slowFrame ? 0.03 : 0);
      if (slow <= 0.75) return 'ok';
      if (reduced) return 'stop';
      reduced = true;
      slow = measured = 0;
      return 'reduce';
    },
  };
}
