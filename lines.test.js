import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER } from './brain.js';
import { parts, WHERE } from './lines.js';

const first = () => 'a', words = (key, pick = first) => parts(key, pick).filter((p) => typeof p === 'string');

test('the letter lines put the name after the right words', () => {
  assert.deepEqual(words('ask-beis'), ['find', 'name-beis-a']);
  assert.deepEqual(words('where-beis'), ['wheres', 'name-beis-a']);
  assert.deepEqual(words('thats-beis'), ['thats', 'name-beis-a']);
  assert.deepEqual(words('go-beis'), ['yes', 'name-beis-a', 'to-beis']);
  assert.deepEqual(words('pair-beis'), ['name-beis-a', 'animal-beis-a']);
});

test('a picked recording is used in every line that says that name, and nowhere else', () => {
  const pick = (what) => (what === 'name-tes' ? 'z' : 'a');
  for (const kind of ['ask', 'where', 'thats', 'go', 'pair']) assert.ok(words(`${kind}-tes`, pick).includes('name-tes-z'), kind);
  assert.ok(!words('ask-ches', pick).join().includes('-z'));
});

test('the fact starts with the animal, and says where the letter is when the word does not start with it', () => {
  assert.deepEqual(words('fact-beis'), ['animal-beis-a', 'fact-beis']);
  assert.deepEqual(words('fact-veis'), ['animal-veis-a', 'the-veis', 'at-the-end', 'animal-veis-a', 'name-veis-a', 'fact-veis']);
  assert.equal(WHERE.chaf, 'in-the-middle');
});

test('the endings are all said to be at the end', () => { for (const id of ['chafs', 'mems', 'nuns', 'feis', 'tzadis']) assert.equal(WHERE[id], 'at-the-end'); });

test('any other line is one recording, played as it is', () => {
  assert.deepEqual(parts('g-hello', first), ['g-hello']);
  assert.deepEqual(parts('clue-beis', first), ['clue-beis']);
});

test('every line of every letter starts and ends with a recording, with short pauses between', () => {
  for (const id of ORDER) for (const kind of ['ask', 'where', 'thats', 'pair', 'go', 'clue', 'fact']) {
    const p = parts(`${kind}-${id}`, first); assert.equal(typeof p[0], 'string'); assert.equal(typeof p.at(-1), 'string');
    for (const x of p) if (typeof x === 'number') assert.ok(x >= 0 && x <= 0.6, `${kind}-${id} pauses ${x}`);
  }
});
