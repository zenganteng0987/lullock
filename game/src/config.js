// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The palette stays low-contrast night blue and violet, readable even at the dimmest point.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The centre of the moon dial, in logical pixels. */
export const CENTRE = { x: 640, y: 352 };

/**
 * The three rings of the dial, innermost first. Each ring carries its stars at fixed relative
 * angles; one of them is the gold guide star at relative angle 0, which the player turns to
 * the notch at the top of the dial.
 */
export const RINGS = [
  { radius: 132, stars: 7, turnSpeed: 0.5 },
  { radius: 208, stars: 9, turnSpeed: 0.45 },
  { radius: 284, stars: 11, turnSpeed: 0.4 },
];

/** Where the notch sits on every ring: straight up, so the guide star rests at the top. */
export const NOTCH_ANGLE = -Math.PI / 2;

/** How close the guide star must be to the notch before the ring settles. */
export const SETTLE_TOLERANCE = 0.12;

/** Seconds a ring takes to ease into its settled angle once it is close enough. */
export const SETTLE_EASE_SECONDS = 1.4;

/** How much darker the scene gets per settled constellation (three rings: 0.60 at most). */
export const DIM_PER_RING = 0.2;

/** The dim level while the breathing cue runs, deeper than play ever gets. */
export const DIM_BREATHING = 0.72;

/** How fast the dim level chases its target, per second: slow, never a jump. */
export const DIM_EASE_PER_SECOND = 0.22;

/** The fastest a drag may turn a ring, radians a second: turning stays gentle on purpose. */
export const DRAG_MAX_SPEED = 1.6;

/** Seconds of one slow breath in, and one slow breath out. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 4;

/** How many slow breaths close the session before the goodnight screen. */
export const BREATHS = 3;

/** Seconds of quiet after the last ring settles before the breathing cue begins. */
export const BREATHING_DELAY_SECONDS = 1.2;

export const PALETTE = {
  skyTop: '#1a2140',
  skyBottom: '#0a0c1e',
  backdrop: '#07081a',
  ring: '#8f97c9',
  ringSelected: '#c9cdf0',
  star: '#dfe6ff',
  guideStar: '#f2c94c',
  settledStar: '#7d86b8',
  notch: '#f2c94c',
  moon: '#f5eeda',
  text: '#e8ebf7',
  muted: '#9aa1c7',
  breathCircle: '#c9cdf0',
  dim: '#04050f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
