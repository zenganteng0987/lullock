// Drawing only: the dial's state and the current phase in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Soft glows, canvas text for the words, and one dim veil over everything that is
// meant to darken; the breathing words are drawn after the veil so they stay readable.
import { CENTRE, FIELD, FONT, NOTCH_ANGLE, PALETTE } from './config.js';
import { breathRadius, breathState, breathWords } from './breathing-cue.js';
import { createRandom } from './random.js';
import { PHASE_BREATHING, PHASE_GOODNIGHT } from './moon-dial.js';

/** The faint background stars, fixed by seed so every visit shows the same sky. */
const SKY_STARS = (() => {
  const random = createRandom(7);
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 0.6 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
    });
  }
  return stars;
})();

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** A pointer's client position, turned into logical playfield coordinates. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);
    return { x: (x - view.x) / view.scale, y: (y - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, alpha) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.globalAlpha = alpha === undefined ? 1 : alpha;
    context.textAlign = align;
    context.fillText(value, x, y);
    context.globalAlpha = 1;
  }

  function drawSky(now) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of SKY_STARS) {
      const glow = 0.35 + 0.25 * Math.sin(now / 1400 + star.twinkle);
      context.globalAlpha = glow;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon() {
    // A quiet crescent in the top right, the one light that never dims.
    const x = 1120;
    const y = 96;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(x, y, 34, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skyTop;
    context.beginPath();
    context.arc(x + 16, y - 8, 30, 0, Math.PI * 2);
    context.fill();
  }

  function drawRing(ring, selected, dim) {
    const faint = 1 - dim * 0.55;
    context.globalAlpha = (selected ? 0.85 : 0.45) * faint;
    context.strokeStyle = selected ? PALETTE.ringSelected : PALETTE.ring;
    context.lineWidth = selected ? 2.5 : 1.5;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, ring.radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;

    // The notch: a small gold tick at the top of the ring, where the guide star must rest.
    const notchX = CENTRE.x + ring.radius * Math.cos(NOTCH_ANGLE);
    const notchY = CENTRE.y + ring.radius * Math.sin(NOTCH_ANGLE);
    context.globalAlpha = 0.9 * faint;
    context.strokeStyle = PALETTE.notch;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(notchX, notchY - 10);
    context.lineTo(notchX, notchY + 10);
    context.stroke();
    context.globalAlpha = 1;

    for (const star of ring.stars) {
      const angle = ring.angle + star.relative;
      const x = CENTRE.x + ring.radius * Math.cos(angle);
      const y = CENTRE.y + ring.radius * Math.sin(angle);
      if (star.guide) {
        if (ring.settled) {
          context.globalAlpha = 0.75 * faint;
          context.fillStyle = PALETTE.settledStar;
          context.beginPath();
          context.arc(x, y, 4, 0, Math.PI * 2);
          context.fill();
        } else {
          context.save();
          context.shadowColor = PALETTE.guideStar;
          context.shadowBlur = 18;
          context.fillStyle = PALETTE.guideStar;
          context.beginPath();
          context.arc(x, y, star.size, 0, Math.PI * 2);
          context.fill();
          context.restore();
        }
      } else {
        context.globalAlpha = (ring.settled ? 0.35 : 0.8) * faint;
        context.fillStyle = ring.settled ? PALETTE.settledStar : PALETTE.star;
        context.beginPath();
        context.arc(x, y, star.size, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  function drawCentreMoon() {
    // A small sleeping moon at the dial's centre: closed eyes, at rest.
    context.globalAlpha = 0.9;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, 26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skyBottom;
    context.beginPath();
    context.arc(CENTRE.x + 12, CENTRE.y - 6, 22, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  function drawWords(dial, selectedRing, soundOn) {
    context.textBaseline = 'alphabetic';
    text('Lullock', 48, 76, 44, PALETTE.text, 'left');
    text('turn the rings · settle the stars · drift off', 48, 108, 17, PALETTE.muted, 'left');
    // Three small moons, top right: one lights softly for each settled constellation.
    for (let index = 0; index < dial.rings.length; index += 1) {
      const x = 1000 + index * 36;
      context.globalAlpha = dial.rings[index].settled ? 0.95 : 0.3;
      context.fillStyle = PALETTE.moon;
      context.beginPath();
      context.arc(x, 62, 9, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    const hint = soundOn
      ? 'drag a ring to turn it · ← → turn · Tab choose a ring · M sound off'
      : 'drag a ring to turn it · ← → turn · Tab choose a ring · M sound on';
    if (dial.phase === 'play') text(hint, FIELD.width / 2, FIELD.height - 28, 16, PALETTE.muted, 'center');
    if (!dial.rings[selectedRing].settled && dial.phase === 'play') {
      text('turn the gold star to the notch at the top', FIELD.width / 2, FIELD.height - 58, 16, PALETTE.text, 'center', 0.75);
    }
  }

  function drawBreathing(dial) {
    const state = breathState(dial.breathElapsed);
    const radius = breathRadius(state, 70, 165);
    context.globalAlpha = 0.55;
    context.strokeStyle = PALETTE.breathCircle;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y - 20, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 0.25;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y - 20, radius * 0.82, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    context.textBaseline = 'alphabetic';
    text(breathWords(state), CENTRE.x, CENTRE.y - 8, 34, PALETTE.text, 'center');
    text(`breath ${state.breath} of 3`, CENTRE.x, CENTRE.y + 190, 16, PALETTE.muted, 'center');
  }

  function drawGoodnight() {
    context.textBaseline = 'alphabetic';
    text('goodnight', CENTRE.x, CENTRE.y - 30, 56, PALETTE.text, 'center');
    text('the stars are settled · sleep well', CENTRE.x, CENTRE.y + 16, 19, PALETTE.muted, 'center');
  }

  /**
   * Paint one frame: the sky and the dial, then the dim veil, then the breathing words or
   * the goodnight words on top of the veil, so they stay readable at the darkest point.
   */
  function draw(dial, dimLevel, selectedRing, soundOn, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(now);
    drawMoon();
    for (let index = 0; index < dial.rings.length; index += 1) {
      drawRing(dial.rings[index], index === selectedRing, dimLevel);
    }
    drawCentreMoon();
    drawWords(dial, selectedRing, soundOn);
    if (dimLevel > 0) {
      context.globalAlpha = dimLevel;
      context.fillStyle = PALETTE.dim;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.globalAlpha = 1;
    }
    if (dial.phase === PHASE_BREATHING) drawBreathing(dial);
    else if (dial.phase === PHASE_GOODNIGHT) drawGoodnight();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
