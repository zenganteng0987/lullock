// The puzzle itself, with no drawing and no browser in it: three rings of stars around one
// centre, each with a gold guide star the player turns to the notch at the top. A ring that
// comes close enough eases into place and falls asleep; when all three are asleep the session
// moves to the breathing cue, then to goodnight. There is no score, no timer and no fail state.
import {
  BREATHS,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  BREATHING_DELAY_SECONDS,
  NOTCH_ANGLE,
  RINGS,
  SETTLE_EASE_SECONDS,
  SETTLE_TOLERANCE,
} from './config.js';

export const PHASE_PLAY = 'play';
export const PHASE_BREATHING = 'breathing';
export const PHASE_GOODNIGHT = 'goodnight';

export const EVENT_SETTLED = 1;
export const EVENT_BREATHING = 2;
export const EVENT_GOODNIGHT = 4;

/** The signed distance between two angles, wrapped to between -PI and PI. */
export function angleDistance(from, to) {
  let distance = (to - from) % (Math.PI * 2);
  if (distance > Math.PI) distance -= Math.PI * 2;
  if (distance < -Math.PI) distance += Math.PI * 2;
  return distance;
}

/**
 * One ring's stars: the guide star at relative angle 0 and the rest spread around it, each
 * with its own size and a small wobble so no two rings look alike.
 */
function buildStars(count, random) {
  const stars = [{ relative: 0, size: 7, guide: true }];
  for (let index = 1; index < count; index += 1) {
    stars.push({
      relative: (index / count) * Math.PI * 2 + (random() - 0.5) * 0.3,
      size: 2.5 + random() * 2.5,
      guide: false,
    });
  }
  return stars;
}

export function createMoonDial(random) {
  const rings = RINGS.map((ring) => {
    // Start each ring turned well away from the notch, so the first turns are real turns.
    let angle = NOTCH_ANGLE + Math.PI * 0.5 + random() * Math.PI;
    if (Math.abs(angleDistance(angle, NOTCH_ANGLE)) < 0.9) angle += Math.PI * 0.7;
    return {
      radius: ring.radius,
      stars: buildStars(ring.stars, random),
      angle,
      target: NOTCH_ANGLE,
      settled: false,
      settling: 0,
      settleFrom: 0,
    };
  });
  const state = {
    rings,
    settledCount: 0,
    phase: PHASE_PLAY,
    breathElapsed: 0,
    breathingDelay: 0,
  };

  function reset() {
    for (const ring of rings) {
      let angle = NOTCH_ANGLE + Math.PI * 0.5 + random() * Math.PI;
      if (Math.abs(angleDistance(angle, NOTCH_ANGLE)) < 0.9) angle += Math.PI * 0.7;
      ring.angle = angle;
      ring.settled = false;
      ring.settling = 0;
    }
    state.settledCount = 0;
    state.phase = PHASE_PLAY;
    state.breathElapsed = 0;
    state.breathingDelay = 0;
  }

  /** Turn one ring by `radians` (positive turns it clockwise). A settled ring does not move. */
  function turnRing(index, radians) {
    const ring = rings[index];
    if (!ring || ring.settled || ring.settling > 0) return;
    ring.angle += radians;
  }

  /**
   * One fixed step. Returns what happened as bit flags, so the caller can chime and dim
   * without the dial knowing about sound or light.
   */
  function step(dt) {
    let events = 0;
    if (state.phase === PHASE_PLAY) {
      for (const ring of rings) {
        if (ring.settled) continue;
        if (ring.settling > 0) {
          ring.settling += dt;
          const progress = Math.min(1, ring.settling / SETTLE_EASE_SECONDS);
          const eased = 1 - (1 - progress) * (1 - progress);
          ring.angle = ring.settleFrom + angleDistance(ring.settleFrom, ring.target) * eased;
          if (progress >= 1) {
            ring.angle = ring.target;
            ring.settled = true;
            ring.settling = 0;
            state.settledCount += 1;
            events |= EVENT_SETTLED;
          }
          continue;
        }
        if (Math.abs(angleDistance(ring.angle, ring.target)) <= SETTLE_TOLERANCE) {
          ring.settling = dt;
          ring.settleFrom = ring.angle;
        }
      }
      if (state.settledCount === rings.length) {
        state.breathingDelay += dt;
        if (state.breathingDelay >= BREATHING_DELAY_SECONDS) {
          state.phase = PHASE_BREATHING;
          state.breathElapsed = 0;
          events |= EVENT_BREATHING;
        }
      }
    } else if (state.phase === PHASE_BREATHING) {
      state.breathElapsed += dt;
      const breathLength = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
      if (state.breathElapsed >= breathLength * BREATHS) {
        state.phase = PHASE_GOODNIGHT;
        events |= EVENT_GOODNIGHT;
      }
    }
    return events;
  }

  // Staging helpers, used only by the screenshot scenes: they set the dial to a moment a
  // real session reaches, so the screenshots show the game as it is actually played.
  function setRingSettled(index) {
    const ring = rings[index];
    ring.angle = ring.target;
    ring.settled = true;
    ring.settling = 0;
    state.settledCount = rings.filter((item) => item.settled).length;
  }

  function setRingAngle(index, angle) {
    rings[index].angle = angle;
  }

  function beginBreathing(elapsed) {
    for (let index = 0; index < rings.length; index += 1) setRingSettled(index);
    state.phase = PHASE_BREATHING;
    state.breathElapsed = elapsed;
  }

  return { state, reset, turnRing, step, setRingSettled, setRingAngle, beginBreathing };
}
