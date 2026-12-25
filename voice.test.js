// The recordings on disk: everything the game can ask for is there. (The one that checks files, so it reads them straight from the folder.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ORDER } from './brain.js';
import { LETTERS } from './letters.js';
import { parts, WHERE } from './lines.js';

const at = (f) => new URL(f, import.meta.url), { cuts, versions, labels } = JSON.parse(readFileSync(at('voice/index.json')));
const app = readFileSync(at('app.js'), 'utf8');

test('every line of every letter can be said, with every version of its names', () => {
  for (const id of ORDER) for (const kind of ['ask', 'where', 'thats', 'pair', 'go', 'clue', 'fact']) {
    const n = Math.max(versions[`name-${id}`].length, versions[`animal-${id}`].length);
    for (let i = 0; i < n; i++) for (const p of parts(`${kind}-${id}`, (what) => versions[what][i % versions[what].length])) if (typeof p === 'string') assert.ok(cuts[p], `${kind}-${id} needs ${p}`);
  }
});

test('every name has a choice of recordings, and every label belongs to one', () => {
  for (const id of ORDER) for (const kind of ['name', 'animal']) assert.ok(versions[`${kind}-${id}`].length >= 2, `${kind}-${id}`);
  for (const k of Object.keys(labels)) assert.ok(cuts[k], k);
});

test('the general lines the game asks for are all there', () => {
  const asked = [...app.matchAll(/'(g-[a-z0-9]+)'/g)].map((m) => m[1]); assert.ok(asked.length > 8);
  for (const k of [...asked, 'g-five', 'g-ten', 'g-twenty', 'g-main', 'g-all']) assert.ok(cuts[k], k);
});

test('the recordings sit inside their files, one after another', () => {
  for (const [k, [bank, start, long]] of Object.entries(cuts)) { assert.ok(existsSync(at(`voice/${bank}.mp3`)), bank); assert.ok(start > 0 && long > 0.15 && long < 13, `${k} ${start} ${long}`); }
});

test('every letter has its word, a real place on the map and both pictures', () => {
  assert.deepEqual(Object.keys(LETTERS).sort(), [...ORDER].sort());
  for (const [id, L] of Object.entries(LETTERS)) {
    for (const k of ['ch', 'name', 'en', 'place', 'clue']) assert.ok(L[k], `${id} ${k}`);
    assert.equal(L.word.length, 3); assert.ok(L.word[1], id); assert.equal(Boolean(L.word[0]), Boolean(WHERE[id]), `${id}: is the letter first in the word?`);
    const [lat, lon] = L.at; assert.ok(Math.abs(lat) <= 90 && Math.abs(lon) <= 180, id); assert.ok(existsSync(at(`img/${id}.webp`)) && existsSync(at(`img/${id}-s.webp`)), id);
  }
});
