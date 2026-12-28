import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readingRound, readingSummary, WORDS, VOWELS } from './reading.js';
const sounds = JSON.parse(readFileSync(new URL('./voice/index.json', import.meta.url), 'utf8'));

test('six correctly pointed Hebrew words, with chirik and its yud kept together', () => {
  const spellings = ['דַּף', 'גַּל', 'פִּיל', 'שִׁיר', 'דֶּגֶל', 'שֶׁמֶשׁ'];
  assert.deepEqual(WORDS.map(w => w.parts.join('').normalize('NFC')), spellings.map(s => s.normalize('NFC')));
  for (const w of WORDS) {
    const v = VOWELS.find(v => v.id === w.vowel);
    assert.ok(w.parts[0].includes(v.mark));
    assert.equal(w.parts.length, w.sounds.length);
    assert.ok(w.parts.every(s => !/^\p{M}/u.test(s)));
    if (w.vowel === 'chirik') assert.ok(w.parts[0].endsWith('י'));
  }
});

test('the same consonant is demonstrated before a vowel check, and both words are taught before picture choices', () => {
  for (const v of VOWELS) {
    const steps = readingRound(v.id);
    assert.deepEqual(steps.map(s => s.kind), ['blend', 'listen', 'blend', 'listen', 'build', 'build', 'picture', 'picture']);
    const mixing = new Set();
    for (const i of [1, 3]) {
      const { target, choices } = steps[i];
      assert.equal(target, steps[i - 1].target);
      assert.ok(choices.every(c => c.letter === target.letter));
      assert.equal(new Set(choices.map(c => c.text)).size, 2);
      assert.equal(choices.filter(c => c.text.includes(v.mark)).length, 1);
      assert.ok(choices.includes(target));
      mixing.add(choices.find(c => c !== target).key.slice(-1));
    }
    assert.equal(mixing.size, 2);
    assert.deepEqual(new Set(steps.slice(4, 6).map(s => s.word)), new Set(steps.slice(6).map(s => s.word)));
  }
});

test('all picture rounds have three distinct choices with a single correct picture', () => {
  for (const n of [0, 0.19, 0.5, 0.85, 0.999]) {
    for (const lesson of [...VOWELS.map(v => v.id), 'hunt']) {
      const cards = readingRound(lesson, () => n).filter(s => s.kind === 'picture');
      assert.equal(new Set(cards.map(s => s.word.id)).size, lesson === 'hunt' ? 6 : 2);
      for (const { word, choices } of cards) {
        assert.ok(lesson === 'hunt' || word.vowel === lesson);
        assert.equal(new Set(choices.map(c => c.name)).size, 3);
        assert.equal(choices.filter(c => c === word).length, 1);
      }
    }
  }
});

test('all activity prompts, vowels, parts and words have recorded voice clips', () => {
  const keys = new Set(['start', 'tap', 'find', 'word', 'picture', 'try', 'done'].map(k => 'rd-' + k));
  for (const w of WORDS) [w.id, ...w.sounds].forEach(k => keys.add('rd-' + k));
  for (const v of VOWELS) {
    keys.add('rd-' + v.id);
    keys.add('rd-' + v.sound);
    for (const s of readingRound(v.id)) if (s.kind === 'blend') {
      keys.add(s.target.key);
      assert.ok(sounds.versions['name-' + s.target.letter].length);
    }
  }
  for (const key of keys) {
    const [bank, start, duration] = sounds.cuts[key] ?? [];
    assert.equal(bank, 'reading', key);
    assert.ok(start >= 0 && duration > 0, key);
  }
});

test('parent summary distinguishes picture clues from independent answers and ignores corrupted fields', () => {
  assert.equal(readingSummary(), readingSummary({ words: { daf: { tries: -3 }, fish: { tries: 44 } }, blends: 'bad' }));
  const summary = readingSummary({ blends: { segol: { tries: 2, first: 1 } }, words: { gal: { tries: 3, first: 2 }, daf: { tries: 1, first: 4 } } });
  assert.match(summary, /2 of 6 words/);
  assert.match(summary, /3 of 4 matches/);
  assert.match(summary, /Review Segol/);
});
