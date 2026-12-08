// Sound, synthesised with WebAudio: no audio files, no network. A kick is a low thump,
// a whistle is a bright tone with a wobble, and a cheer is filtered noise that swells
// and fades. The context is created on the first gesture, so a headless screenshot
// run stays silent and never throws.

let context = null;
let master = null;

function ensureContext() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
  } catch {
    context = null;
  }
  return context;
}

/** Safe to call any time: nothing happens until a gesture has unlocked sound. */
export function unlockSound() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function tone(freq, seconds, type, volume, slideTo) {
  const ctx = ensureContext();
  if (!ctx || !master) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish: a failed note never stops the match.
  }
}

function noise(seconds, volume) {
  const ctx = ensureContext();
  if (!ctx || !master) return;
  try {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const swell = Math.min(1, (i / ctx.sampleRate) * 4);
      const fade = Math.max(0, 1 - i / length);
      data[i] = (Math.random() * 2 - 1) * swell * fade;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  } catch {
    // Sound is garnish: a failed cheer never stops the match.
  }
}

/** A boot hitting the ball. */
export function playKick(hard) {
  tone(hard ? 110 : 150, 0.12, 'sine', hard ? 0.7 : 0.4, 55);
}

/** The referee's whistle; long for full time, short for a goal. */
export function playWhistle(long) {
  const ctx = ensureContext();
  if (!ctx || !master) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const wobble = ctx.createOscillator();
    const wobbleGain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 2350;
    wobble.type = 'sine';
    wobble.frequency.value = 28;
    wobbleGain.gain.value = 120;
    wobble.connect(wobbleGain);
    wobbleGain.connect(osc.frequency);
    const seconds = long ? 1.4 : 0.5;
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    wobble.start();
    osc.stop(ctx.currentTime + seconds);
    wobble.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish: a failed whistle never stops the match.
  }
}

/** The crowd rising for a goal. */
export function playCheer() {
  noise(1.6, 0.55);
}
