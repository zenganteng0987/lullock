// Boot and the one loop: input is read every frame, the dial advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), the dimmer chases its target, and the
// renderer paints what is there. One session: turn the rings, settle the stars, breathe,
// goodnight.
//
// ?seed=N fixes the sky and the rings' starting angles. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createMoonDial, EVENT_BREATHING, EVENT_GOODNIGHT, EVENT_SETTLED, PHASE_BREATHING, PHASE_GOODNIGHT } from './moon-dial.js';
import { createDimmer } from './dimming.js';
import { createSoftSound } from './soft-sound.js';
import { ACTION_TOGGLE_SOUND, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const dial = createMoonDial(createRandom(seed));
const dimmer = createDimmer();
const sound = createSoftSound();
const renderer = createRenderer(canvas);

function runShot(name) {
  stageShot(name, dial, dimmer);
  let painted = 0;
  function paint() {
    renderer.draw(dial.state, dimmer.level(), 0, false, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.title = 'lullock shot ready';
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the session's turns.
  function announce(message) {
    status.textContent = message;
  }

  function handleEvents(events) {
    if (events & EVENT_SETTLED) {
      sound.chime();
      const left = dial.state.rings.length - dial.state.settledCount;
      announce(left === 0 ? 'All three constellations are settled.' : `${dial.state.settledCount} of 3 constellations settled.`);
    }
    if (events & EVENT_BREATHING) announce('Breathe in… breathe out…');
    if (events & EVENT_GOODNIGHT) announce('Goodnight. Sleep well.');
  }

  function step() {
    const actions = input.takeActions();
    if (actions & ACTION_TOGGLE_SOUND) {
      const muted = sound.toggleMuted();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    const turn = input.takeTurn(STEP);
    if (turn.radians !== 0) {
      sound.ensure();
      dial.turnRing(turn.ring, turn.radians);
    }
    const events = dial.step(STEP);
    dimmer.setTarget(dimmer.targetFor(dial.state.settledCount, dial.state.phase === PHASE_BREATHING || dial.state.phase === PHASE_GOODNIGHT));
    dimmer.step(STEP);
    sound.setQuiet(dimmer.level());
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(dial.state, dimmer.level(), input.selectedRing(), sound.isMuted() === false && sound.isStarted(), now);
  }

  // A first pointer press or key wakes the sound; the pad then hums underneath the session.
  const wakeSound = () => sound.ensure();
  canvas.addEventListener('pointerdown', wakeSound);
  window.addEventListener('keydown', wakeSound);

  // A small read-only handle for local checks: the session's settled count, phase and dim.
  window.__lullockState = () => ({
    settled: dial.state.settledCount,
    phase: dial.state.phase,
    dim: dimmer.level(),
    angles: dial.state.rings.map((ring) => ring.angle),
  });

  announce('Lullock. Turn the rings, settle the stars, drift off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
