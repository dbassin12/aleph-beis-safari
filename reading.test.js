import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { readingRound, readingSummary, WORDS, VOWELS } from './reading.js';
import { routeMenu } from './routes.js';
import { wordArt } from './word-art.js';

const at = file => new URL(file, import.meta.url);
const { cuts, versions } = JSON.parse(readFileSync(at('voice/index.json')));
const wordsFor = id => WORDS.filter(w => w.vowel === id);
const ids = items => items.map(item => item.id);
const original = ['daf', 'gal', 'pil', 'shir', 'degel', 'shemesh'];
const matched = ids => Object.fromEntries(ids.map(id => [id, { tries: 2, first: 2 }]));

test('14 lessons cover all vowel signs, including both shvas and vav with shuruk', () => {
  const signs = {
    patach: 0x05b7, chirik: 0x05b4, segol: 0x05b6, kamatz: 0x05b8,
    tzeirei: 0x05b5, cholam: 0x05b9, kubutz: 0x05bb, shuruk: 0x05bc,
    shvana: 0x05b0, shvanach: 0x05b0, katan: 0x05c7,
    chatafpatach: 0x05b2, chatafsegol: 0x05b1, chatafkamatz: 0x05b3
  };
  assert.deepEqual(ids(VOWELS), Object.keys(signs));
  assert.deepEqual(VOWELS.map(v => v.sound), [
    'ah', 'ee', 'eh', 'aw', 'ay', 'oh', 'oo', 'oo', 'quick uh', 'quiet',
    'short aw', 'quick ah', 'quick eh', 'quick aw'
  ]);
  for (const v of VOWELS) {
    assert.equal(v.mark, String.fromCodePoint(signs[v.id]), v.id);
    assert.ok(v.example.includes(v.id === 'shuruk' ? 'וּ' : v.mark), v.label);
    assert.ok(wordsFor(v.id).length >= 2, v.label);
  }
  assert.throws(() => readingRound('missing'), RangeError);
});

// Check the exact tap boundary as well as the printed word. In particular, a
// yud, vav or silent shva must not be sounded as a third, separate syllable.
test('38 pointed words keep each vowel with its letter and use the intended sound clips', () => {
  const expected = {
    daf: 'דַּ|ף da f', gal: 'גַּ|ל ga l', har: 'הַ|ר ha r', bas: 'בַּ|ת ba s', bayis: 'בַּ|יִת ba yis',
    pil: 'פִּי|ל pi l', shir: 'שִׁי|ר shi r', kis: 'כִּי|ס ki s',
    degel: 'דֶּ|גֶל de gel', shemesh: 'שֶׁ|מֶשׁ she mesh', deles: 'דֶּ|לֶת de les',
    dag: 'דָּ|ג daw g', yad: 'יָ|ד yaw d',
    ner: 'נֵ|ר nay r', etz: 'עֵ|ץ ay ts', ben: 'בֵּ|ן bay n', lev: 'לֵ|ב lay v', sefer: 'סֵ|פֶר say fer',
    kos: 'כּוֹ|ס koh s', dov: 'דֹּ|ב doh v', or: 'אוֹ|ר oh r',
    sulam: 'סֻ|לָּם su lawm', sukkah: 'סֻ|כָּה su kaw',
    sus: 'סוּ|ס su s', lul: 'לוּ|ל lu l', toos: 'תּוּ|ת tu s',
    devash: 'דְּ|בַשׁ shvad vash', gedi: 'גְּ|דִי shvag di',
    migdal: 'מִגְ|דָּל mig dal', yalda: 'יַלְ|דָּה yal daw',
    ozni: 'אׇזְ|נִי awz ni', botnim: 'בׇּטְ|נִים bawt nim',
    chamor: 'חֲ|מוֹר cha mor', ari: 'אֲ|רִי shorta ri',
    egoz: 'אֱ|גוֹז shorte goz', emes: 'אֱ|מֶת shorte mes',
    oniyah: 'אֳ|נִיָּה shorto niyah', choli: 'חֳ|לִי chaw li'
  };
  assert.equal(WORDS.length, 38);
  assert.deepEqual(ids(WORDS).sort(), Object.keys(expected).sort());
  assert.equal(new Set(WORDS.map(w => w.name)).size, 38);
  for (const w of WORDS) {
    const [parts, ...clips] = expected[w.id].normalize('NFC').split(' ');
    assert.deepEqual(w.parts, parts.split('|'), w.id);
    assert.deepEqual(w.sounds, clips, w.id);
    for (const part of w.parts) assert.match(part, /^(?:[א-ת]\p{M}*)+$/u, w.id);
    const v = VOWELS.find(v => v.id === w.vowel);
    assert.ok(w.parts[0].includes(v.id === 'shuruk' ? 'וּ' : v.mark), w.id);
    if (v.id === 'shvana') assert.match(w.parts[0], /^[א-ת]ְּ?$/u);
    if (v.id === 'shvanach') assert.match(w.parts[0], /^[א-ת]\p{M}+[א-ת]ְ$/u);
  }
});

test('two modeled blends precede listening checks with different sounds on the same consonant', () => {
  const modeled = {
    patach: ['ma', 'da'], chirik: ['mi', 'di'], segol: ['me', 'de'],
    kamatz: ['maw', 'daw'], tzeirei: ['may', 'day'], cholam: ['moh', 'doh'],
    kubutz: ['moo', 'doo'], shuruk: ['moo', 'doo'], shvana: ['shvad', 'shvag'],
    shvanach: ['mig', 'yal'], katan: ['bawt', 'awz'], chatafpatach: ['shorta', 'cha'],
    chatafsegol: ['shorte', 'heh'], chatafkamatz: ['shorto', 'chaw']
  };
  for (const v of VOWELS) {
    const steps = readingRound(v.id, () => 0);
    const words = wordsFor(v.id);
    assert.deepEqual(steps.map(s => s.kind), ['blend', 'listen', 'blend', 'listen',
      ...words.map(() => 'build'), ...words.map(() => 'picture')], v.id);
    assert.notEqual(steps[0].target.text, steps[2].target.text);
    assert.deepEqual([steps[0].target.key, steps[2].target.key], modeled[v.id].map(k => 'rd-' + k));
    for (const i of [1, 3]) {
      const { target, choices } = steps[i];
      assert.equal(steps[i].v, v);
      assert.equal(target, steps[i - 1].target);
      assert.equal(choices.length, 2);
      assert.ok(choices.includes(target));
      const other = choices.find(c => c !== target);
      assert.equal(other.letter, target.letter);
      assert.equal(other.text[0], target.text[0]);
      // A dagesh in the daled of דּוֹ is not a shuruk.
      const sign = v.id === 'shuruk' ? 'וּ' : v.mark;
      assert.ok(target.text.includes(sign) && !other.text.includes(sign), v.id);
      assert.notEqual(other.text.normalize('NFC'), target.text.normalize('NFC'), v.id);
      assert.notEqual(other.label, target.label, v.id);
      assert.notEqual(other.key, target.key, v.id);
    }
    for (const kind of ['build', 'picture']) {
      const cards = steps.filter(s => s.kind === kind);
      assert.deepEqual(cards.map(s => s.word.id).sort(), ids(words).sort(), v.id);
    }
  }
});

test('every added picture has its own illustration', () => {
  const additions = WORDS.filter(w => !original.includes(w.id));
  const illustrations = additions.map(w => wordArt[w.id]);
  for (const w of additions) assert.match(wordArt[w.id], /<(rect|path|circle|ellipse|g)\b/, w.id);
  assert.equal(new Set(illustrations).size, additions.length);
});

test('each picture question offers one correct answer and two distinct, unambiguous alternatives', () => {
  const similar = [['bas', 'yalda', 'ben'], ['egoz', 'botnim'], ['or', 'shemesh', 'ner'], ['bayis', 'sukkah', 'lul']];
  for (const n of [0, 0.19, 0.5, 0.85, 0.999]) {
    for (const lesson of [...ids(VOWELS), 'hunt']) {
      const cards = readingRound(lesson, () => n).filter(s => s.kind === 'picture');
      for (const { word, choices } of cards) {
        assert.equal(choices.length, 3);
        assert.equal(new Set(choices.map(c => c.name)).size, 3);
        assert.equal(choices.filter(c => c === word).length, 1);
        const group = similar.find(g => g.includes(word.id));
        if (group) assert.equal(choices.filter(c => group.includes(c.id)).length, 1, word.id);
      }
    }
  }
});

test('six-word hunts prioritize unseen pictures, then rotate through the entire collection', () => {
  const p = { words: matched(original) };
  for (let i = 0; i < 6; i++) {
    const before = structuredClone(p);
    const round = readingRound('hunt', () => 0.5, p);
    assert.deepEqual(p, before);
    assert.equal(round.length, 6);
    assert.ok(round.every(s => s.kind === 'picture'));
    assert.equal(new Set(round.map(s => s.word.id)).size, 6);
    // The six least-practiced words may be presented in any order.
    const triesFor = w => p.words[w.id]?.tries || 0;
    const ascending = (a, b) => a - b;
    assert.deepEqual(round.map(s => triesFor(s.word)).sort(ascending),
      WORDS.map(triesFor).sort(ascending).slice(0, 6));
    for (const { word } of round) {
      p.words[word.id] = { tries: triesFor(word) + 1 };
    }
  }
  assert.deepEqual(Object.keys(p.words).sort(), ids(WORDS).sort());
});

test('recordings cover prompts, vowel sequences, letter names, both listening choices, word parts and words', () => {
  const keys = new Set([
    'rd-start', 'rd-tap', 'rd-blend', 'rd-find', 'rd-word', 'rd-picture', 'rd-try', 'rd-done',
    'rd-ah', 'rd-ee', 'rd-eh', 'rd-away', 'rd-shabbos', 'rd-ayex', 'rd-ohex', 'rd-oo',
    'rd-shvad', 'rd-shvag', 'rd-hintsilent', 'rd-shorta', 'rd-shorte', 'rd-shorto'
  ]);
  for (const w of WORDS) [w.id, ...w.sounds].forEach(k => keys.add('rd-' + k));
  for (const v of VOWELS) {
    assert.ok(v.voice.length, v.id);
    v.voice.forEach(key => keys.add(key));
    for (const [target, other] of v.models) {
      keys.add(target.key);
      keys.add(other.key);
      if (target.letter) {
        const name = 'name-' + target.letter;
        assert.ok(versions[name]?.length, name);
        for (const take of versions[name]) keys.add(name + '-' + take);
      }
    }
  }
  assert.deepEqual([...keys].filter(k => !cuts[k]), []);
  const banks = new Set();
  for (const key of keys) {
    const [bank, start, duration] = cuts[key];
    assert.ok(Number.isFinite(start) && start >= 0 && Number.isFinite(duration) && duration > 0, key);
    banks.add(bank);
  }
  for (const bank of banks) assert.ok(statSync(at('voice/' + bank + '.mp3')).size > 0, bank);
  for (const v of VOWELS) for (const [a, b] of v.models) assert.notDeepEqual(cuts[a.key], cuts[b.key], v.id);
});

test('four menu pages expose every lesson, retain all six original stars and offer a hunt on every page', () => {
  const p = { words: matched(original), blends: {} };
  const rendered = [];
  for (let group = 0; group < 4; group++) {
    const html = routeMenu({ vowels: VOWELS, words: WORDS, p, group, art: w => w.name, he: s => s, icon: () => '' });
    assert.ok(html.includes('data-do="group-' + group + '" aria-pressed="true"'));
    for (let tab = 0; tab < 4; tab++) assert.ok(html.includes('data-do="group-' + tab + '"'));
    assert.ok(html.includes('data-do="hunt"') && html.includes('6/38'));
    const lessons = VOWELS.filter(v => v.group === group);
    assert.equal(lessons.length, [4, 4, 3, 3][group]);
    for (const v of lessons) {
      const set = wordsFor(v.id);
      const earned = set.filter(w => original.includes(w.id)).length;
      assert.ok(html.includes(v.label + ', ' + v.sound + '. ' + earned + ' of ' + set.length), v.id);
    }
    rendered.push(...[...html.matchAll(/data-do="([a-z]+)"/g)].map(m => m[1]).filter(id => id !== 'hunt'));
  }
  assert.deepEqual(rendered, ids(VOWELS));
});

test('parent summary carries over old answers, distinguishes clues and ignores corrupted fields', () => {
  assert.equal(readingSummary(), readingSummary({ words: { daf: { tries: -3 }, fish: { tries: 44 } }, blends: 'bad' }));
  const old = readingSummary({ words: matched(original), blends: matched(['patach', 'chirik', 'segol']) });
  assert.match(old, /6 of 38 words/);
  assert.match(old, /3 of 14/);
  const summary = readingSummary({ blends: { segol: { tries: 2, first: 1 } }, words: { gal: { tries: 3, first: 2 }, daf: { tries: 1, first: 4 } } });
  assert.match(summary, /2 of 38 words/);
  assert.match(summary, /3 of 4 matches/);
  assert.match(summary, /Review Segol/);
  const complete = readingSummary({ words: matched(ids(WORDS)), blends: matched(ids(VOWELS)) });
  assert.match(complete, /38 of 38 words/);
  assert.match(complete, /14 of 14/);
});
