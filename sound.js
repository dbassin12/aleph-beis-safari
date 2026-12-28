// All the sound: the narrator's recordings (one MP3 per letter, cut up by voice/index.json) and the small
// sound effects, which are made here from tones and noise, so there are no other files to load.

let ctx, voiceBus, fxBus, index = {}, versions = {}, labels = {}, speaking = null, asleep = false;
const files = new Map();    // the MP3s as downloaded (small)
const decoded = new Map();  // the last few, unpacked (big), oldest first
const KEEP = 10;

export async function loadIndex() {
  const r = await fetch('voice/index.json?v=3');
  ({ cuts: index, versions, labels } = await r.json());
}

/** Downloads one voice file, so its lines can play without a wait later. */
export function fetchBank(name) {
  if (!files.has(name)) {
    files.set(name, fetch(`voice/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(`voice ${name}: ${r.status}`); return r.arrayBuffer(); })
      .catch((e) => { files.delete(name); throw e; }));
  }
  return files.get(name);
}

function bank(name) {
  if (decoded.has(name)) { const b = decoded.get(name); decoded.delete(name); decoded.set(name, b); return b; }
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const b = fetchBank(name).then((raw) => new Offline(1, 44100, 44100).decodeAudioData(raw.slice(0)));
  b.catch(() => decoded.delete(name));
  decoded.set(name, b);
  while (decoded.size > KEEP) decoded.delete(decoded.keys().next().value);
  return b;
}

/** Gets the lines of these letters ready to play at once. */
export const prepare = (...names) => { for (const n of names) bank(n).catch(() => {}); };

// An iPhone mutes a web page's sounds when its ring switch is off, unless an ordinary recording is playing too. So on iPhones and iPads a
// silent one plays along while the game is on screen. (navigator.audioSession would do it as well, but not for a page inside another page.)
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const quiet = apple ? new Audio('voice/quiet.mp3') : null;
if (quiet) { quiet.loop = true; quiet.preload = 'auto'; quiet.disableRemotePlayback = true; }

/** Phones only allow sound after a touch, so every touch calls this. */
export function unlock() {
  if (quiet?.paused) quiet.play().catch(() => {}); // refused or cut short: the next touch tries again
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    voiceBus = ctx.createGain(); voiceBus.gain.value = 1.15; voiceBus.connect(out);
    fxBus = ctx.createGain(); fxBus.gain.value = 0.5; fxBus.connect(out);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

/** The page has gone out of sight (another app, a locked phone): the sound stops where it is, and `wake` carries on from there. */
export const pause = () => { asleep = true; if (speaking) arm(speaking); quiet?.pause(); if (ctx?.state === 'running') ctx.suspend().catch(() => {}); };
export const wake = () => { asleep = false; if (speaking) arm(speaking); };
/** The versions there are of a name, best first: takes('name-beis'). */
export const takes = (what) => versions[what] ?? [];
/** What a version is called, if it says the name another way, such as Tzadik for Tzadi. */
export const label = (what, take) => labels[`${what}-${take}`];
/** How long a line runs: a list of recordings, with pauses in seconds between them. */
export const seconds = (line) => line.reduce((sum, p) => sum + (typeof p === 'number' ? p : index[p]?.[2] ?? 1), 0);

export function hush() {
  if (!speaking) return;
  const s = speaking; speaking = null;
  s.cancelled = true; silence(s);
}
function silence(s) {
  s.timers.forEach(clearTimeout);
  if (s.gain) { s.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); for (const node of s.nodes) try { node.stop(ctx.currentTime + 0.12); } catch { /* already over */ } }
}
/** Sets the timers that belong to a line. They go by the sound's own clock, which stands still while the page is out of sight. */
function arm(s) { s.timers.forEach(clearTimeout); s.timers = asleep ? [] : s.marks.map(([when, fn]) => setTimeout(fn, Math.max(0, when - ctx.currentTime) * 1000)); }

/** Says one line, a list of recordings with pauses in seconds between them, and resolves when it is over. A line that gets cut off never
 *  resolves, so whatever was waiting on it stops there too. `after` is a breath of silence before it starts. `heard` is called once the
 *  second recording has begun (the name in "Find Beis"), or at the end if there is no sound; now and then more than once. */
export function say(line, after = 0, heard = () => {}) {
  hush();
  const me = speaking = { cancelled: false, nodes: [], marks: [], timers: [] };
  return new Promise((done) => {
    const over = () => { me.timers.forEach(clearTimeout); if (!me.cancelled) { if (speaking === me) speaking = null; heard(); done(); } };
    const cuts = line.map((p) => (typeof p === 'number' ? p : index[p]));
    if (!ctx || cuts.includes(undefined)) { setTimeout(over, 900); return; }
    const slow = new Promise((_, no) => { setTimeout(() => no(new Error('slow')), 4000); });
    Promise.race([Promise.all(cuts.map((c) => (typeof c === 'number' ? c : bank(c[0])))), slow]).then((buffers) => {
      if (me.cancelled) return;
      me.gain = ctx.createGain(); me.gain.connect(voiceBus); let when = ctx.currentTime + 0.02 + after; const starts = [];
      cuts.forEach((c, i) => {
        if (typeof c === 'number') { when += c; return; }
        const node = ctx.createBufferSource(); node.buffer = buffers[i]; node.connect(me.gain); node.start(when, c[1], c[2] + 0.05); me.nodes.push(node); starts.push(when); when += c[2];
      });
      me.nodes[me.nodes.length - 1].onended = over;
      me.marks = [[(starts[1] ?? when) + 0.25, heard], [when + 2, () => { silence(me); over(); }]]; arm(me); // the second: if the phone never says the line is over, carry on without it
    }, () => { setTimeout(over, 900); }); // no sound to be had: keep the game moving
  });
}

// ---------- effects ----------
const tone = (freq, when, long, { type = 'sine', vol = 0.3, to = freq, attack = 0.004 } = {}) => {
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + long + 0.05);
};
let noiseBuffer;
const hiss = (when, long, { freq = 2000, q = 0.8, vol = 0.4, to = freq, type = 'bandpass' } = {}) => {
  if (!noiseBuffer) { noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + when, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noiseBuffer; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, long / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  n.connect(f); f.connect(g); g.connect(fxBus); n.start(t, Math.random() * 0.5); n.stop(t + long + 0.05);
};
// A soft wooden-bar note: the main tone, a quiet one two octaves up, and the tap of the mallet.
const bar = (freq, when, vol = 0.34) => { tone(freq, when, 0.7, { vol }); tone(freq * 4, when, 0.16, { vol: vol * 0.3 }); hiss(when, 0.025, { freq: 1800, vol: vol * 0.35 }); };

const EFFECTS = {
  tap: () => bar(523, 0, 0.16),
  right: () => { bar(659, 0); bar(880, 0.11); },
  wrong: () => { tone(196, 0, 0.22, { type: 'triangle', vol: 0.3, to: 165 }); hiss(0, 0.04, { freq: 500, vol: 0.2 }); },
  star: () => [784, 988, 1175, 1568].forEach((f, i) => bar(f, i * 0.09, 0.26)),
  big: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => bar(f, i * 0.12, 0.3)),
  focus: () => { tone(2200, 0, 0.07, { vol: 0.16 }); tone(2200, 0.12, 0.09, { vol: 0.16 }); },
  shutter: () => { hiss(0, 0.045, { freq: 3400, vol: 0.9 }); tone(150, 0, 0.05, { type: 'square', vol: 0.12 }); hiss(0.085, 0.06, { freq: 2300, vol: 0.7 }); tone(110, 0.085, 0.05, { type: 'square', vol: 0.1 }); },
  flip: () => hiss(0, 0.13, { freq: 900, to: 3200, vol: 0.28 }),
  pin: () => { tone(300, 0, 0.14, { vol: 0.3, to: 760 }); },
  whoosh: () => hiss(0, 0.5, { freq: 300, to: 1500, vol: 0.3, q: 0.6 }),
};
export const fx = (name) => { if (ctx) EFFECTS[name](); };

/** The propeller. Call it to start; call what it returns to land. */
export function engine() {
  if (!ctx) return () => {};
  const t = ctx.currentTime, g = ctx.createGain(), low = ctx.createBiquadFilter(), chop = ctx.createGain(), lfo = ctx.createOscillator(), deep = ctx.createGain();
  low.type = 'lowpass'; low.frequency.setValueAtTime(260, t); low.frequency.linearRampToValueAtTime(620, t + 0.9);
  chop.gain.value = 0.7; lfo.frequency.setValueAtTime(12, t); lfo.frequency.linearRampToValueAtTime(24, t + 0.9); deep.gain.value = 0.3; lfo.connect(deep); deep.connect(chop.gain);
  const oscs = [74, 111.5, 148].map((f, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.7, t); o.frequency.linearRampToValueAtTime(f, t + 0.9); o.detune.value = i * 7; o.connect(low); o.start(t); return o; });
  low.connect(chop); chop.connect(g); g.connect(fxBus); lfo.start(t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.5);
  let off = false;
  return () => {
    if (off) return; off = true;
    const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, 0.18);
    for (const o of oscs) { o.frequency.cancelScheduledValues(n); o.frequency.setTargetAtTime(50, n, 0.3); }
    for (const o of [...oscs, lfo]) o.stop(n + 1.2);
  };
}

// Play a single wildlife effect on the already unlocked game audio context.
// Rapid taps replace the previous call. Leaving the photo always stops it.
export function wildlifePlayer(signal) {
  let playing, version = 0;
  const stop = () => { version++; playing?.stop(); playing = null; };
  signal.addEventListener('abort', stop, {once:true});
  return async url => {
    if (!ctx || signal.aborted) return;
    stop();
    const call = version;
    try {
      const response = await fetch(url,{signal});
      if (!response.ok) return;
      const data = await ctx.decodeAudioData(await response.arrayBuffer());
      if (signal.aborted || version !== call) return;
      const node = ctx.createBufferSource();
      node.buffer = data;
      node.connect(fxBus);
      node.start();
      playing = node;
      node.onended = () => { if (playing === node) playing = null; };
    } catch { /* The picture and lesson can still play. */ }
  };
}
