// The closing breathing cue, as pure numbers: which breath the session is on, whether it is
// breathing in or out, and how far through that half-breath it is. The renderer turns those
// numbers into the circle and the words; nothing here draws or sounds anything.
import { BREATHS, BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';

export const BREATH_LENGTH = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;

/**
 * The cue's state at `elapsed` seconds since it began: the breath number (1-based), 'in' or
 * 'out', and progress through that half (0 to 1). Past the last breath it reports done.
 */
export function breathState(elapsed) {
  const breath = Math.floor(elapsed / BREATH_LENGTH) + 1;
  if (breath > BREATHS) return { breath: BREATHS, half: 'out', progress: 1, done: true };
  const within = elapsed % BREATH_LENGTH;
  if (within < BREATH_IN_SECONDS) {
    return { breath, half: 'in', progress: within / BREATH_IN_SECONDS, done: false };
  }
  return { breath, half: 'out', progress: (within - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS, done: false };
}

/** The circle's radius for a breath state: it grows as the player breathes in, shrinks out. */
export function breathRadius(state, smallest, largest) {
  const eased = state.progress * state.progress * (3 - 2 * state.progress);
  const swell = state.half === 'in' ? eased : 1 - eased;
  return smallest + (largest - smallest) * swell;
}

/** The words the cue shows for a breath state, paced to the slow breaths. */
export function breathWords(state) {
  if (state.done) return 'goodnight';
  return state.half === 'in' ? 'breathe in…' : 'breathe out…';
}
