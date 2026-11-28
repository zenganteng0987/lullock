// The screenshot scenes behind ?shot=start|play|end. Each one stages a moment a real session
// reaches — the dial's own state is set to it, so the frame is what the game really looks
// like there, and the same seed always gives the same frame.
import { NOTCH_ANGLE } from './config.js';

/**
 * Set the dial and the dimmer to the named scene (start, play or end; any other name is
 * start) and return the phase to draw.
 */
export function stageShot(name, dial, dimmer) {
  dial.reset();
  if (name === 'play') {
    // Two constellations settled, the third still turning: the scene half dimmed.
    dial.setRingSettled(0);
    dial.setRingSettled(1);
    dial.setRingAngle(2, NOTCH_ANGLE + 0.9);
    dimmer.setLevel(0.4);
    return { phase: 'play' };
  }
  if (name === 'end') {
    // Every constellation settled, mid-way through the first slow breath in: the dimmest.
    dial.beginBreathing(2.0);
    dimmer.setLevel(0.72);
    return { phase: 'breathing' };
  }
  // Start: nothing settled yet, the scene at its brightest.
  dimmer.setLevel(0);
  return { phase: 'play' };
}
