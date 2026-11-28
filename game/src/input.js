// Keyboard and pointer input. A drag turns the ring under the pointer; arrow keys turn the
// selected ring; Tab or up/down chooses another ring; M toggles the sound. Turning is capped
// per frame so a fast flick still turns the ring slowly, the way the game wants it.
// `toLogical` turns a pointer's client position into playfield coordinates (the renderer owns
// the scaling, so this file never guesses at it).
import { CENTRE, DRAG_MAX_SPEED, RINGS } from './config.js';

export const ACTION_TOGGLE_SOUND = 1;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const NEXT_RING = new Set(['Tab', 'ArrowUp', 'ArrowDown']);
const TOGGLE_SOUND = new Set(['KeyM']);
const START_SOUND = new Set(['Space', 'Enter']);

/** The ring whose circle the pointer is nearest to, or -1 when it is nowhere near a ring. */
function ringAt(x, y) {
  const dx = x - CENTRE.x;
  const dy = y - CENTRE.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  let best = -1;
  let bestGap = 34;
  for (let index = 0; index < RINGS.length; index += 1) {
    const gap = Math.abs(distance - RINGS[index].radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = index;
    }
  }
  return best;
}

export function createInput(canvas, toLogical) {
  let selected = 0;
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let lastAngle = 0;
  let pendingTurn = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (NEXT_RING.has(event.code)) {
      if (!event.repeat) selected = (selected + 1) % RINGS.length;
    } else if (TOGGLE_SOUND.has(event.code)) {
      if (!event.repeat) actions |= ACTION_TOGGLE_SOUND;
    } else if (START_SOUND.has(event.code)) {
      // Space or Enter only wakes the sound; it never hurries the game.
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    const ring = ringAt(point.x, point.y);
    if (ring !== -1) {
      selected = ring;
      dragging = true;
      lastAngle = Math.atan2(point.y - CENTRE.y, point.x - CENTRE.x);
      canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const point = toLogical(event.clientX, event.clientY);
    const angle = Math.atan2(point.y - CENTRE.y, point.x - CENTRE.x);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    pendingTurn += delta;
    lastAngle = angle;
  });
  const endDrag = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    selectedRing: () => selected,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /**
     * How far the selected ring should turn this frame, in radians: the drag's turn first,
     * else the held arrow keys', each capped so the ring never spins fast.
     */
    takeTurn(dt) {
      let radians = 0;
      if (dragging) {
        const cap = DRAG_MAX_SPEED * dt;
        radians = Math.max(-cap, Math.min(cap, pendingTurn));
        pendingTurn -= radians;
      } else if (left !== right) {
        radians = (right ? 1 : -1) * RINGS[selected].turnSpeed * dt;
      }
      return { ring: selected, radians };
    },
  };
}
