// node --test brain.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, LOOKALIKES, MAIN, ORDER, REGULAR, bringBack, choices, found, fresh, isSolid, merge, next, nextNew, record, revive, startOver, cheer } from './brain.js';

const seeded = (n) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };

/** Plays until every letter is found, tapping wrong with chance `miss`; returns the log. */
function play({ miss = 0, seed = 1, limit = 2000, state = fresh() }) {
  const rng = seeded(seed); const log = []; let s = state;
  while (found(s).length < ORDER.length && log.length < limit) {
    const t = next(s, { rng });
    const wrong = t.options.filter((x) => x !== t.id && rng() < miss);
    log.push({ ...t, wrong }); s = record(s, { ...t, wrong });
  }
  return { log, s };
}

test('starts with Aleph and has all 32 letter forms', () => {
  assert.equal(next(fresh()).id, 'aleph');
  assert.equal(next(fresh()).kind, 'trip');
  assert.equal(ORDER.length, 32);
  assert.equal(new Set(ORDER).size, 32);
});

test('new letters come in school order, each ending right after its regular letter', () => {
  const trips = play({}).log.filter((t) => t.kind === 'trip').map((t) => t.id);
  assert.deepEqual(trips, ORDER);
  assert.deepEqual(ORDER.filter((id) => !ENDINGS.includes(id)), MAIN);
  assert.deepEqual(ENDINGS.map((id) => ORDER[ORDER.indexOf(id) - 1]), ['chaf', 'mem', 'nun', 'fei', 'tzadi']);
});

test('a game that was already past Chaf meets the endings it missed next, then goes on', () => {
  let s = fresh(); const met = [];
  for (const id of MAIN.slice(0, 16)) s = record(s, { kind: 'trip', id }); // as far as Nun with no endings, the way the game used to go
  for (let i = 0; i < 4; i++) { met.push(nextNew(s)); s = record(s, { kind: 'trip', id: met.at(-1) }); }
  assert.deepEqual(met, ['chafs', 'mems', 'nuns', 'samech']);
});

test('a regular letter and its ending share a screen only once the one asked for is getting solid', () => {
  let together = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed); let s = fresh();
    while (found(s).length < ORDER.length) {
      const t = next(s, { rng }), pair = t.options.some((x) => REGULAR[x] === t.id || REGULAR[t.id] === x);
      if (pair) { together++; assert.ok(t.kind === 'check' && s.got[t.id].s >= 2, `${t.kind} ${t.id}: ${t.options}`); }
      s = record(s, { ...t, wrong: t.options.filter((x) => x !== t.id && rng() < 0.1) });
    }
  }
  assert.ok(together > 0, 'they do meet in the end');
});

test('the choices always hold the right letter, once, and never repeat', () => {
  for (let seed = 1; seed <= 40; seed++) for (const t of play({ miss: 0.3, seed }).log) {
    assert.equal(t.options.filter((x) => x === t.id).length, 1);
    assert.equal(new Set(t.options).size, t.options.length);
    assert.ok(t.options.length >= 2 && t.options.length <= 4, `${t.options.length} choices`);
  }
});

test('a new letter is never shown beside a lookalike', () => {
  for (let seed = 1; seed <= 40; seed++) for (const t of play({ miss: 0.3, seed }).log) {
    if (t.kind === 'trip') assert.ok(!t.options.some((x) => LOOKALIKES[t.id].includes(x)), `${t.id}: ${t.options}`);
  }
});

test('lookalikes do turn up once a letter is getting solid', () => {
  let s = fresh();
  for (const id of ['aleph', 'gimmel', 'daled', 'reish', 'hey']) s = record(s, { kind: 'trip', id });
  s.got.daled.s = 2;
  assert.ok(choices(s, 'daled', 3, { tricky: true, rng: seeded(3) }).includes('reish'));
  assert.ok(!choices(s, 'daled', 3, { tricky: false, rng: seeded(3) }).includes('reish'));
});

test('a letter just found is checked right away', () => {
  let s = fresh();
  for (const id of ['aleph', 'beis', 'veis']) s = record(s, { kind: 'trip', id });
  const t = next(s);
  assert.equal(t.kind, 'check');
  assert.equal(t.id, 'veis');
});

test('missing slows new letters down, but never stops them', () => {
  const good = play({ miss: 0, seed: 5 }); const rough = play({ miss: 0.6, seed: 5 });
  assert.equal(found(rough.s).length, 32);
  assert.ok(rough.log.length > good.log.length, `${rough.log.length} vs ${good.log.length}`);
  assert.ok(good.log.length < 100, `${good.log.length} turns for a perfect player`);
});

test('a missed letter comes back soon', () => {
  let s = fresh();
  for (const id of MAIN.slice(0, 6)) s = record(s, { kind: 'trip', id });
  for (const id of MAIN.slice(0, 6)) s.got[id].s = 3;
  s.due = [];
  s = record(s, { kind: 'check', id: 'gimmel', wrong: ['aleph'] });
  const seen = [];
  for (let i = 0; i < 6; i++) { const t = next(s, { rng: seeded(i + 1) }); seen.push(t.id); s = record(s, t); }
  assert.ok(seen.includes('gimmel') && seen.includes('aleph'), seen.join(' '));
});

test('three clean checks earn the star, and a miss can lose it', () => {
  let s = record(fresh(), { kind: 'trip', id: 'aleph' });
  s = record(s, { kind: 'check', id: 'aleph' }); s = record(s, { kind: 'check', id: 'aleph' });
  assert.ok(isSolid(s, 'aleph'));
  s = record(s, { kind: 'check', id: 'aleph', wrong: ['beis'] });
  assert.ok(!isSolid(s, 'aleph'));
});

test('tapping a letter in the album goes straight there, and new ones carry on from it', () => {
  let s = record(fresh(), { kind: 'trip', id: 'aleph' });
  const t = next(s, { wish: 'lamed' });
  assert.deepEqual([t.kind, t.id], ['trip', 'lamed']);
  s = record(s, t);
  assert.equal(nextNew(s), 'mem');
});

test('after an ending, new ones carry on from its regular letter', () => {
  let s = fresh();
  for (const id of ['aleph', 'mem', 'mems']) s = record(s, { kind: 'trip', id });
  assert.equal(nextNew(s), 'nun');
});

test('skipped letters are picked up once the last one is found', () => {
  let s = fresh();
  for (const id of ['aleph', ...ORDER.slice(ORDER.indexOf('lamed'))]) s = record(s, { kind: 'trip', id });
  assert.equal(nextNew(s), 'beis');
});

test('an answer the game had to show earns nothing toward the star, and is asked again soon', () => {
  let s = fresh();
  for (const id of MAIN.slice(0, 6)) s = record(s, { kind: 'trip', id });
  const before = { ...s, due: [] }, after = record(before, { kind: 'check', id: 'gimmel', hinted: true });
  assert.equal(after.got.gimmel.s, before.got.gimmel.s, 'no step toward the star');
  assert.deepEqual(after.recent, before.recent, 'not counted as a miss either');
  assert.deepEqual(after.due, [{ id: 'gimmel', at: after.step + 2 }]);
  assert.equal(record(fresh(), { kind: 'trip', id: 'aleph', hinted: true }).got.aleph.s, 0, 'nor on a trip');
});

test('once everything is found it keeps offering checks, never the same letter twice running', () => {
  let { s } = play({}); let last = null;
  for (let i = 0; i < 100; i++) {
    const t = next(s, { rng: seeded(i + 9) });
    assert.equal(t.kind, 'check'); assert.notEqual(t.id, last); assert.equal(t.options.length, 4);
    last = t.id; s = record(s, t);
  }
});

test('a saved game survives storage, and a broken one falls back to something playable', () => {
  const { s } = play({ miss: 0.2, seed: 7, limit: 30 });
  assert.deepEqual(revive(JSON.parse(JSON.stringify(s))), s);
  for (const junk of [null, undefined, 'x', {}, { got: { nope: { s: 9 } }, due: 'x', lastTrip: 'zzz' }]) assert.equal(next(revive(junk)).kind, 'trip');
});

test('celebrates 5, 10, 20 and all 32, once each', () => {
  let s = fresh(); const seen = [];
  for (const id of ORDER) {
    s = record(s, { kind: 'trip', id });
    const [kind, after] = cheer(s); s = after;
    if (kind) seen.push([found(s).length, kind]);
    assert.equal(cheer(s)[0], null, 'never twice in a row');
  }
  assert.deepEqual(seen, [[5, 'five'], [10, 'ten'], [20, 'twenty'], [32, 'all']]);
  assert.deepEqual(revive(JSON.parse(JSON.stringify(s))).cheered, s.cheered, 'survives saving');
  assert.deepEqual(revive({ got: {} }).cheered, [], 'an older save still works');
});

test('two saved copies join up: the longer game wins, and pictures only the other one has are kept', () => {
  const trips = (...ids) => ids.reduce((s, id) => record(s, { kind: 'trip', id }), fresh());
  const phone = trips('aleph', 'beis', 'veis'), tablet = trips('aleph', 'lamed'), both = merge(phone, tablet);
  assert.deepEqual(found(both), ['aleph', 'beis', 'veis', 'lamed']);
  assert.equal(both.lastTrip, 'veis');
  assert.deepEqual(merge(tablet, phone), both, 'whichever way round');
  for (const part of [phone, tablet, both]) assert.deepEqual(merge(both, part), both, 'joining again changes nothing');
  assert.deepEqual(merge(fresh(), phone), phone, 'a new phone gets the whole game back');
  assert.deepEqual(found(phone), ['aleph', 'beis', 'veis'], 'the copies themselves are left alone');
});

test('a late copy of an older moment never undoes what happened since', () => {
  const before = play({ limit: 25, miss: 0.3, seed: 4 }).s, after = record(before, next(before, { rng: seeded(2) }));
  assert.deepEqual(merge(after, before), after);
});

test('starting over beats an older copy, however long that one was', () => {
  const long = play({ limit: 40 }).s, again = fresh(1700000000000);
  assert.deepEqual(merge(long, again), again); assert.deepEqual(merge(again, long), again);
  assert.equal(revive(JSON.parse(JSON.stringify(again))).begun, again.begun, 'survives saving');
});

test('a recording picked on one phone reaches the other, whichever game is longer', () => {
  const picked = { at: 50, takes: { 'name-beis': '31' } }, a = { ...fresh(), step: 3, voice: picked }, b = { ...fresh(), step: 9 };
  for (const n of [merge(a, b), merge(b, a)]) { assert.equal(n.step, 9); assert.deepEqual(n.voice, picked); }
  assert.equal(merge(a, fresh()), a); // nothing new: the very same object, so nothing is written back
});

test('recordings picked on two phones are joined, and the later pick wins', () => {
  const a = { ...fresh(), voice: { at: 50, takes: { 'name-beis': '31', 'name-tes': '11' } } }, b = { ...fresh(), voice: { at: 80, takes: { 'name-tes': '21' } } };
  for (const n of [merge(a, b), merge(b, a)]) assert.deepEqual(n.voice, { at: 80, takes: { 'name-beis': '31', 'name-tes': '21' } });
});

test('starting over puts the old pictures by, and they can be brought back along with any new ones', () => {
  const old = play({ limit: 40 }).s, [empty, kept] = startOver(old, null, 1000);
  assert.deepEqual(found(empty), []); assert.equal(empty.begun, 1000); assert.deepEqual(found(kept), found(old));
  const since = record(empty, { kind: 'trip', id: 'saf' }), back = bringBack(since, kept, 2000);
  assert.deepEqual(found(back), [...found(old), 'saf']);
  assert.deepEqual(merge(since, back), back, 'and it beats the copy in the account');
});

test('starting over twice does not lose the pictures from the first time', () => {
  const old = play({ limit: 40 }).s, [empty, kept] = startOver(old, null, 1000), [, both] = startOver(record(empty, { kind: 'trip', id: 'saf' }), kept, 2000);
  assert.deepEqual(found(both), [...found(old), 'saf']);
});

test('starting over keeps the recordings that were picked', () => {
  const picked = { at: 50, takes: { 'name-beis': '31' } }, old = { ...fresh(), step: 9, voice: picked }, over = fresh(1000, old.voice);
  assert.equal(over.step, 0); assert.deepEqual(over.voice, picked); assert.equal(merge(old, over).step, 0); assert.deepEqual(merge(old, over).voice, picked);
});

test('odd saved recordings are dropped', () => {
  assert.deepEqual(revive({ voice: { at: 'x', takes: { 'name-beis': 7, 'name-tes': '21' } } }).voice, { at: 0, takes: { 'name-tes': '21' } });
  assert.deepEqual(revive({ voice: null }).voice, { at: 0, takes: {} }); assert.deepEqual(revive(null).voice, { at: 0, takes: {} });
});
