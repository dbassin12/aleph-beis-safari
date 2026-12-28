import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, record } from './brain.js';

const disk = new Map();
function browser() {
  disk.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) }
  });
}
let n = 0;
const tab = () => import('./family.js?session=' + n++);
const blank = { guided: true, focus: [], reading: {}, missions: [], stats: {} };

test('the original player keeps the original album, even on a new tab', async () => {
  browser(); disk.set('aleph-beis-safari', 'old album');
  const f = await tab();
  assert.deepEqual(f.profile(), { id: 'first', avatar: '🦁', label: 'Lion' });
  assert.deepEqual(f.extras(), blank);
  f.update({ guided: false, reading: { lesson: 3 }, focus: ['aleph', 'gimmel'] });
  const again = await tab();
  assert.equal(again.active(), 'first');
  assert.deepEqual(again.extras(), f.extras());
  assert.equal(disk.get('aleph-beis-safari'), 'old album');
});
test('switching animals keeps focus, missions and reading separate, including in two open tabs', async () => {
  browser(); const lion = await tab(), sibling = await tab();
  lion.update({ reading: { lesson: 1 } });
  assert.equal(sibling.choosePlayer('penguin'), true);
  assert.deepEqual(sibling.extras(), blank);
  sibling.update({ guided: false, reading: { lesson: 4 }, missions: [{ ids: ['aleph', 'beis', 'ches'], at: 1 }] });
  assert.equal(lion.active(), 'first');
  lion.update({ focus: ['daled'] });
  assert.deepEqual(lion.extras().reading, { lesson: 1 });
  assert.deepEqual(lion.extras().missions, []);
  const freshTab = await tab();
  assert.equal(freshTab.active(), 'penguin');
  assert.deepEqual(freshTab.extras(), sibling.extras());
  freshTab.choosePlayer('first');
  assert.deepEqual(freshTab.extras(), lion.extras());
});
test('denied local storage keeps separate temporary progress', async () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('Denied'); } });
  const f = await tab();
  f.update({ focus: ['shin'] });
  f.choosePlayer('bear');
  f.update({ focus: ['nun'] });
  assert.deepEqual(f.extras().focus, ['nun']);
  f.choosePlayer('first');
  assert.deepEqual(f.extras().focus, ['shin']);
});
test('invalid data is ignored and the focus list has at most five distinct real letters', async () => {
  browser(); disk.set('aleph-beis-safari:players','{"active":"toString","ids":"x"}');
  disk.set('aleph-beis-safari:extras:first', '{bad');
  const f = await tab();
  assert.equal(f.active(), 'first');
  assert.deepEqual(f.extras(), blank);
  assert.equal(f.choosePlayer('__proto__'), false);
  f.update({ focus: ['aleph', 'aleph', 'not-here', 'beis', 'hey', 'gimmel', 'nun', 'shin'],
    reading: null, stats: { bad: { tries: 10 }, hey: { tries: -1 } }, missions: [null, {}, 23] });
  assert.deepEqual(f.extras(), { ...blank, focus:['aleph', 'beis', 'hey', 'gimmel', 'nun'] });
});
test('confusions count once per pair per prompt, and help never counts as independent', async () => {
  browser(); const f = await tab();
  f.logAnswer({ id:'beis', wrong:['veis', 'veis'] });
  f.logAnswer({ id:'veis', wrong:['beis'] });
  f.logAnswer({ id:'beis', hinted:true });
  f.logAnswer({ id:'beis' });
  const { tries, alone, mixed } = f.report(fresh());
  assert.equal(tries, 4); assert.equal(alone, 1);
  assert.deepEqual(mixed, [{ id:'beis', other:'veis', n:2 }]);
});
test('suggestions use existing letter scores, favoring unmastered letters and preserving final forms', async () => {
  browser(); const f = await tab();
  let s = fresh();
  for (const id of ['aleph', 'beis', 'chaf']) s = record(s, { id,kind:'trip' });
  s.got.beis.s = 3; s.got.chaf.s = 0;
  const { stars, suggested } = f.report(s);
  assert.deepEqual(stars, ['beis']);
  assert.deepEqual(suggested, ['chaf', 'aleph', 'chafs']);
});
