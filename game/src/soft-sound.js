// The sound, all of it made in code: a soft two-note pad that hums underneath the session
// and a single gentle chime when a constellation settles. No audio file is loaded, and the
// volume only ever falls as the scene dims. Sound starts on the player's first gesture,
// because a browser will not play audio before one.
export function createSoftSound() {
  let context = null;
  let master = null;
  let padGain = null;
  let muted = false;
  let started = false;

  /** Build the audio graph on the first gesture; safe to call again afterwards. */
  function ensure() {
    if (started) {
      if (context && context.state === 'suspended') void context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.05;
    master.connect(context.destination);

    // Two low sines a fifth apart, through a soft low-pass, breathing almost inaudibly.
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    filter.connect(master);
    padGain = context.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(filter);
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    for (const frequency of [174.61, 261.63]) {
      const tone = context.createOscillator();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      tone.connect(padGain);
      tone.start();
    }
    lfo.start();
    started = true;
  }

  /** `quiet` runs 0 (full, at the start) to 1 (the dimmest end): the pad fades with the light. */
  function setQuiet(quiet) {
    if (!master || !context) return;
    const level = muted ? 0 : 0.05 * (1 - 0.8 * Math.max(0, Math.min(1, quiet)));
    master.gain.setTargetAtTime(level, context.currentTime, 0.8);
  }

  /** One soft chime, a high sine that fades over a slow second and a half. */
  function chime() {
    if (!context || !master || muted) return;
    const tone = context.createOscillator();
    tone.type = 'sine';
    tone.frequency.value = 523.25;
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    tone.connect(gain);
    gain.connect(master);
    tone.start(now);
    tone.stop(now + 1.7);
  }

  function toggleMuted() {
    muted = !muted;
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.05, context.currentTime, 0.2);
    return muted;
  }

  return { ensure, setQuiet, chime, toggleMuted, isMuted: () => muted, isStarted: () => started };
}
