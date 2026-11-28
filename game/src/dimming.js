// How dark the scene is, and how it gets there: one number that chases its target slowly,
// so the light never jumps. Each settled constellation deepens the target a little; the
// breathing cue deepens it further still.
import { DIM_BREATHING, DIM_EASE_PER_SECOND, DIM_PER_RING } from './config.js';

export function createDimmer() {
  let level = 0;
  let target = 0;

  function setTarget(next) {
    target = Math.max(0, Math.min(1, next));
  }

  /** The target from how many constellations have settled, and whether breathing has begun. */
  function targetFor(settledCount, breathing) {
    return breathing ? DIM_BREATHING : settledCount * DIM_PER_RING;
  }

  function step(dt) {
    const gap = target - level;
    const move = DIM_EASE_PER_SECOND * dt;
    if (Math.abs(gap) <= move) level = target;
    else level += Math.sign(gap) * move;
  }

  /** Set the level at once (the screenshot scenes stage a moment, they do not wait for it). */
  function setLevel(next) {
    level = next;
    target = next;
  }

  return { level: () => level, setTarget, targetFor, step, setLevel };
}
