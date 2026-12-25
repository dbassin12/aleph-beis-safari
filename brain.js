// Decides what comes next: a trip to a new animal, or a quick check of letters already found.
// Pure logic, no screen and no sound, so it can be tested on its own (brain.test.js).

export const MAIN = ['aleph', 'beis', 'veis', 'gimmel', 'daled', 'hey', 'vav', 'zayin', 'ches', 'tes', 'yud', 'kaf', 'chaf', 'lamed',
  'mem', 'nun', 'samech', 'ayin', 'pei', 'fei', 'tzadi', 'kuf', 'reish', 'shin', 'sin', 'taf', 'saf'];
/** The five that look different at the end of a word, each with its regular letter. In the album and in the game they come right after it. */
export const REGULAR = { chafs: 'chaf', mems: 'mem', nuns: 'nun', feis: 'fei', tzadis: 'tzadi' };
export const ENDINGS = Object.keys(REGULAR);
export const ORDER = MAIN.flatMap((id) => [id, ...ENDINGS.filter((e) => REGULAR[e] === id)]);

// Letters a child mixes up. They only share a screen once the one being asked for is getting solid.
const PAIRS = [['beis', 'veis'], ['beis', 'kaf'], ['veis', 'chaf'], ['kaf', 'chaf'], ['gimmel', 'nun'], ['daled', 'reish'], ['daled', 'chafs'], ['reish', 'chafs'],
  ['hey', 'ches'], ['hey', 'saf'], ['ches', 'saf'], ['ches', 'taf'], ['taf', 'saf'], ['vav', 'zayin'], ['vav', 'yud'], ['vav', 'nuns'], ['zayin', 'nuns'], ['chafs', 'nuns'],
  ['tes', 'mem'], ['samech', 'mems'], ['ayin', 'tzadi'], ['tzadi', 'tzadis'], ['ayin', 'tzadis'], ['pei', 'fei'], ['pei', 'kaf'], ['fei', 'chaf'], ['kuf', 'feis'], ['shin', 'sin'],
  ['chaf', 'chafs'], ['mem', 'mems'], ['nun', 'nuns'], ['fei', 'feis']];
export const LOOKALIKES = Object.fromEntries(ORDER.map((id) => [id, PAIRS.filter((p) => p.includes(id)).map(([a, b]) => (a === id ? b : a))]));

export const SOLID = 3; // right on the first tap this many times in a row (roughly) earns the star
const TOP = 5;
const copy = (x) => JSON.parse(JSON.stringify(x));

/** An empty album. `begun` is the time the game was started over, or 0 for a first game. `voice` holds the recordings a grown-up picked, and when. */
export const fresh = (begun = 0, voice = { at: 0, takes: {} }) => ({ v: 1, begun, step: 0, got: {}, due: [], recent: [], lastTrip: null, lastCheck: null, sinceTrip: 0, cheered: [], voice });

/** A saved game, repaired if anything is missing, so an old save never breaks a new version. */
export function revive(saved) {
  const s = fresh();
  if (!saved || typeof saved !== 'object') return s;
  for (const id of ORDER) {
    const g = saved.got?.[id];
    if (g) s.got[id] = { s: Math.max(0, Math.min(TOP, Number(g.s) || 0)), at: Number(g.at) || 0 };
  }
  s.begun = Number(saved.begun) || 0;
  s.step = Number(saved.step) || 0;
  s.due = Array.isArray(saved.due) ? saved.due.filter((d) => s.got[d?.id]).map((d) => ({ id: d.id, at: Number(d.at) || 0 })) : [];
  s.recent = Array.isArray(saved.recent) ? saved.recent.filter((r) => r === 0 || r === 1).slice(-4) : [];
  s.lastTrip = ORDER.includes(saved.lastTrip) ? saved.lastTrip : null;
  s.lastCheck = ORDER.includes(saved.lastCheck) ? saved.lastCheck : null;
  s.sinceTrip = Number(saved.sinceTrip) || 0;
  s.cheered = Array.isArray(saved.cheered) ? saved.cheered.filter((c) => typeof c === 'string') : [];
  s.voice = { at: Number(saved.voice?.at) || 0, takes: Object.fromEntries(Object.entries(saved.voice?.takes ?? {}).filter(([, take]) => typeof take === 'string')) };
  return s;
}

/** Joins two saved copies of the game, this phone's and the account's. The one that began later wins outright, so starting over sticks.
 *  Otherwise the longer game wins and picks up any letters only the other one has. Recordings picked on either one are kept, the later pick first. */
export function merge(a, b) {
  const game = joined(a, b), [older, newer] = a.voice.at > b.voice.at ? [b.voice, a.voice] : [a.voice, b.voice], takes = { ...older.takes, ...newer.takes }, mine = game.voice;
  const same = mine.at === newer.at && Object.keys(takes).length === Object.keys(mine.takes).length && Object.keys(takes).every((k) => takes[k] === mine.takes[k]);
  return same ? game : { ...game, voice: { at: newer.at, takes } };
}
function joined(a, b) {
  if (a.begun !== b.begun) return a.begun > b.begun ? a : b;
  const [main, other] = b.step > a.step ? [b, a] : [a, b], extra = found(other).filter((id) => !main.got[id]);
  if (!extra.length) return main;
  const n = copy(main);
  for (const id of extra) n.got[id] = { s: other.got[id].s, at: Math.min(other.got[id].at, main.step) };
  n.cheered = [...new Set([...main.cheered, ...other.cheered])];
  return n;
}
/** Two albums of one game in one, whenever each of them began. */
const together = (a, b) => merge({ ...a, begun: 0 }, { ...b, begun: 0 });
/** Starting over: an empty album, and the old one to put by in case it was a mistake, along with anything put by before (`kept`). */
export const startOver = (s, kept, time) => [fresh(time, s.voice), kept ? together(s, kept) : s];
/** Puts those pictures back, next to any taken since. This begins later than either album, so it also wins over the copy in the account. */
export const bringBack = (s, kept, time) => ({ ...together(s, kept), begun: time });

export const found = (s) => ORDER.filter((id) => s.got[id]);
export const isSolid = (s, id) => (s.got[id]?.s ?? 0) >= SOLID;

/** The next letter with no picture yet: the ending of a letter that is already found, then onward from the last trip, then any that were skipped. */
export function nextNew(s) {
  const ending = ENDINGS.find((id) => s.got[REGULAR[id]] && !s.got[id]); if (ending) return ending;
  const at = MAIN.indexOf(REGULAR[s.lastTrip] ?? s.lastTrip);
  return [...MAIN.slice(at + 1), ...MAIN.slice(0, at + 1)].find((id) => !s.got[id]) ?? null;
}

const shuffle = (list, rng) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** `count` letters to choose from, the right one included. Lookalikes stay out unless `tricky`, which lets exactly one in. */
export function choices(s, id, count, { tricky = false, rng = Math.random } = {}) {
  const alike = LOOKALIKES[id];
  const known = shuffle(found(s).filter((x) => x !== id), rng);
  const upcoming = ORDER.filter((x) => x !== id && !s.got[x]);
  const others = [];
  const add = (list) => { for (const x of list) if (others.length < count - 1 && !others.includes(x)) others.push(x); };
  if (tricky) add(known.filter((x) => alike.includes(x)).slice(0, 1));
  const clashes = (x) => alike.includes(x);
  add(known.filter((x) => !clashes(x)));
  add(upcoming.filter((x) => !clashes(x)));
  return shuffle([id, ...others], rng);
}

/** What to do now. `wish` is a letter tapped in the album that has no picture yet. */
export function next(s, { wish = null, rng = Math.random } = {}) {
  const have = found(s);
  const trip = (id) => ({ kind: 'trip', id, options: choices(s, id, 3, { rng }) });
  if (wish && !s.got[wish]) return trip(wish);
  const fresh1 = nextNew(s);
  if (have.length < 2 && fresh1) return trip(fresh1);

  // Two checks between trips, and a third when the last few went badly.
  const shaky = s.recent.filter((r) => r === 0).length >= 2;
  const checks = have.length < 4 ? 1 : shaky ? 3 : 2;
  if (fresh1 && s.sinceTrip >= checks) return trip(fresh1);

  const pool = have.filter((x) => x !== s.lastCheck || have.length === 1);
  const justFound = s.sinceTrip === 0 && pool.includes(s.lastTrip) ? s.lastTrip : null; // a new letter gets its first check at once
  const due = justFound ?? s.due.filter((d) => d.at <= s.step && pool.includes(d.id)).sort((a, b) => a.at - b.at)[0]?.id;
  const id = due ?? [...pool].sort((a, b) => (s.got[a].s - s.got[b].s) || (s.got[a].at - s.got[b].at))[0];
  const count = have.length < 3 ? 2 : have.length < 9 ? 3 : 4;
  return { kind: 'check', id, options: choices(s, id, count, { tricky: s.got[id].s >= 2, rng }) };
}

/** Records how it went. `wrong` lists the letters tapped by mistake before the right one. `hinted` means the game had to show which one it was:
 *  that is no mistake, but it earns nothing toward the star either, and the letter comes back soon. */
export function record(s, { kind, id, wrong = [], hinted = false }) {
  const n = copy(s);
  n.step += 1;
  const clean = wrong.length === 0, earned = clean && !hinted;
  const now = n.got[id]?.s ?? 0;
  n.got[id] = { s: kind === 'trip' ? Math.max(now, earned ? 1 : 0) : earned ? Math.min(TOP, now + 1) : clean ? now : Math.max(0, now - 1), at: n.step };
  n.due = n.due.filter((d) => d.id !== id);
  if (kind === 'trip') {
    n.lastTrip = id;
    n.sinceTrip = 0;
    n.due.push({ id, at: n.step });
  } else {
    n.lastCheck = id;
    n.sinceTrip += 1;
    if (earned || !clean) n.recent = [...n.recent, clean ? 1 : 0].slice(-4);
    if (!earned) n.due.push({ id, at: n.step + 2 });
  }
  // A letter tapped by mistake is worth a look of its own soon.
  for (const w of wrong) if (n.got[w] && !n.due.some((d) => d.id === w)) n.due.push({ id: w, at: n.step + 3 });
  return n;
}

/** A round number worth stopping for, once each. Returns what to celebrate (or null) and the state with that noted. */
export function cheer(s) {
  const n = found(s).length, reached = [n >= 5 && 'five', n >= 10 && 'ten', n >= 20 && 'twenty', n === ORDER.length && 'all'].filter(Boolean);
  const kind = reached[reached.length - 1];
  return !kind || s.cheered.includes(kind) ? [null, s] : [kind, { ...s, cheered: reached }];
}
