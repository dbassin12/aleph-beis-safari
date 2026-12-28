// Level 2. Keep each Hebrew letter and its points in one text run. The browser's
// font shaper places the vowel under its consonant. Word cards read right to left.
// Vowels: https://njop.org/hebrew-vowels/
// Checked against the singular absolute forms at pealim.com/dict/ (IDs below).
export const VOWELS = [
  { id: 'patach', label: 'Patach', mark: '\u05b7', sound: 'ah', ending: 'a' },
  { id: 'chirik', label: 'Chirik', mark: '\u05b4', sound: 'ee', ending: 'i' },
  { id: 'segol', label: 'Segol', mark: '\u05b6', sound: 'eh', ending: 'e' }
];

export const WORDS = [
  { id: 'daf', name: 'Page', parts: ['דַּ', 'ף'], sounds: ['da', 'f'], vowel: 'patach' }, // 2689-daf
  { id: 'gal', name: 'Wave', parts: ['גַּ', 'ל'], sounds: ['ga', 'l'], vowel: 'patach' }, // 2653-gal
  // In both of these words the yud belongs with the chirik, so keep them together.
  { id: 'pil', name: 'Elephant', parts: ['פִּי', 'ל'], sounds: ['pi', 'l'], vowel: 'chirik' }, // 5506-pil
  { id: 'shir', name: 'Song', parts: ['שִׁי', 'ר'], sounds: ['shi', 'r'], vowel: 'chirik' }, // 4337-shir
  { id: 'degel', name: 'Flag', parts: ['דֶּ', 'גֶל'], sounds: ['de', 'gel'], vowel: 'segol' }, // 6103-degel
  { id: 'shemesh', name: 'Sun', parts: ['שֶׁ', 'מֶשׁ'], sounds: ['she', 'mesh'], vowel: 'segol' } // 6070-shemesh
];

const stems = [['mem', 'מ', 'm'], ['daled', 'דּ', 'd']];
const sample = (stem, v) => ({
  letter: stem[0],
  text: (stem[1] + v.mark).normalize('NFC'),
  key: 'rd-' + stem[2] + v.ending,
  label: stem[2] + v.sound
});
function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Each warm-up shows the blend, then checks the vowel using the SAME consonant.
// In the independent hunt, the voice never gives away the word before a tap.
export function readingRound(id, random = Math.random) {
  const v = VOWELS.find(x => x.id === id);
  const steps = [], words = WORDS.filter(w => w.vowel === id || id === 'hunt');
  if (v) {
    const others = shuffle(VOWELS.filter(x => x !== v), random);
    stems.forEach((stem, i) => {
      const target = sample(stem, v);
      steps.push({ kind: 'blend', v, target });
      steps.push({ kind: 'listen', v, target, choices: shuffle([target, sample(stem, others[i])], random) });
    });
    words.forEach(word => steps.push({ kind: 'build', word }));
  }
  for (const word of shuffle(words, random)) {
    const others = shuffle(WORDS.filter(w => w !== word && (w.vowel !== id || !v)), random);
    const distractors = v ? [words.find(w => w !== word), others[0]] : others.slice(0, 2);
    steps.push({ kind: 'picture', word, choices: shuffle([word, ...distractors], random) });
  }
  return steps;
}

const count = x => Number.isSafeInteger(x) && x > 0 ? x : 0;
function progressFor(p) {
  const clean = { words: {}, blends: {} };
  for (const [field, entries] of [['words', WORDS], ['blends', VOWELS]]) {
    for (const { id } of entries) {
      const entry = p?.[field]?.[id];
      if (count(entry?.tries)) clean[field][id] = { tries: entry.tries, first: Math.min(entry.tries, count(entry.first)) };
    }
  }
  return clean;
}
export function readingSummary(progress) {
  const p = progressFor(progress), words = Object.values(p.words);
  if (!words.length && !Object.keys(p.blends).length) return 'Try a vowel in Level 2 to start blending sounds.';
  const total = key => words.reduce((sum, w) => sum + w[key], 0);
  const practice = VOWELS.filter(({ id }) => p.blends[id] && p.blends[id].first / p.blends[id].tries < .8).map(v => v.label);
  const review = practice.length === 3 ? practice[0] + ', ' + practice[1] + ' and ' + practice[2] : practice.join(' and ');
  return words.length + ' of 6 words matched to pictures. ' +
    (words.length ? total('first') + ' of ' + total('tries') + (total('tries') === 1 ? ' match' : ' matches') + ' on the first try without a spoken clue. ' : '') +
    (practice.length ? 'Review ' + review + '.' : 'Practiced ' + Object.keys(p.blends).length + ' of 3 vowel sounds.');
}

// Little illustrated field cards. The same six motifs appear throughout the
// activities, so the child can choose a picture without reading any English.
const scenes = {
  daf: '<rect width="100" height="100" fill="#65c7b5"/><g transform="rotate(10 50 50)"><rect x="22" y="18" width="57" height="74" rx="5" fill="#268d92"/><path d="M21 13H60L79 32V87H21Z" fill="#fffdf1"/><path d="M60 13V32H79Z" fill="#ffbb27"/><path d="M33 41h32M33 52h32M33 63h22" stroke="#23516a" stroke-width="5" stroke-linecap="round"/></g>',
  gal: '<rect width="100" height="100" fill="#a4e4f7"/><circle cx="79" cy="23" r="12" fill="#ffbc1a"/><path d="M0 67C23 67 25 32 47 26Q71 18 75 49Q51 36 59 61Q67 75 100 67V100H0Z" fill="#1672ae"/><path d="M0 64C23 65 22 25 48 23Q76 18 79 51Q55 41 53 58Q42 36 60 35C40 25 30 74 0 74" fill="#fff"/><path d="M0 80Q24 83 39 59Q54 85 100 70V100H0Z" fill="#15baba"/><path d="M0 86Q26 95 43 78Q70 97 100 81" stroke="#a5f1ed" stroke-width="5" fill="none"/><circle cx="28" cy="21" r="4" fill="white"/>',
  pil: '<rect width="100" height="100" fill="#f9c951"/><path d="M0 76Q53 50 100 71V100H0Z" fill="#75bb80"/><path d="M39 25C8-3 -8 42 14 70Q26 80 42 51M60 25C91-3 108 42 86 70Q74 80 58 51" fill="#667b9a"/><path d="M33 30C12 8 5 41 20 60Q27 68 33 43M67 30C88 8 95 41 80 60Q73 68 67 43" fill="#e5aaaa"/><rect x="24" y="14" width="52" height="57" rx="24" fill="#a7b9d4"/><path d="M36 52Q37 63 29 71Q42 68 43 55M64 52Q63 63 71 71Q58 68 57 55" fill="#fff7e0"/><path d="M50 53V76C50 93 76 92 76 77" stroke="#a7b9d4" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M45 60h10M45 67h10M45 74h10" stroke="#7086a1" stroke-width="2.6" stroke-linecap="round"/><circle cx="36" cy="42" r="4" fill="#12343b"/><circle cx="64" cy="42" r="4" fill="#12343b"/>',
  shir: '<rect width="100" height="100" fill="#5957a5"/><path d="M39 58V25L85 15V61H76V34L48 40V70H39Z" fill="#fff7dc"/><g fill="#fff7dc"><ellipse cx="34" cy="70" rx="14" ry="11" transform="rotate(-25 34 70)"/><ellipse cx="71" cy="60" rx="14" ry="11" transform="rotate(-25 71 60)"/></g><path d="M20 17l3 10 9 4-9 3-3 10-4-10-9-3 9-4ZM62 73l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffcf45"/>',
  degel: '<rect width="100" height="100" fill="#9cdff7"/><path d="M0 79Q26 64 56 80Q82 65 100 70V100H0Z" fill="#65b87f"/><path d="M25 19Q37 9 57 18T88 17V55Q73 66 53 57T25 58Z" fill="#dd342d"/><path d="M25 19Q37 9 57 18T88 17V25Q73 36 53 27T25 28Z" fill="#ff7658"/><path d="M23 16V83" stroke="#12343b" stroke-width="6" stroke-linecap="round"/><circle cx="23" cy="14" r="6" fill="#ffc21a"/>',
  shemesh: '<rect width="100" height="100" fill="#81d6ef"/><g stroke="#ffb200" stroke-width="7" stroke-linecap="round"><path d="M50 7V93M7 50H93M20 20L80 80M80 20L20 80"/></g><circle cx="50" cy="50" r="31" fill="#ffae00"/><circle cx="50" cy="50" r="25" fill="#ffdb43"/><path d="M31 49Q36 28 55 33" stroke="#fff6ab" stroke-linecap="round" stroke-width="5" fill="none"/>'
};
const art = w => '<svg viewBox="0 0 100 100" aria-hidden="true">' + scenes[w.id] + '</svg>';
const icon = id => '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>';
const he = s => '<b lang="he" dir="rtl">' + s + '</b>';
const mark = v => '<svg class="rd-mark" viewBox="0 0 50 38" aria-hidden="true" fill="currentColor">' +
  ({patach: '<rect x="6" y="15" width="38" height="8" rx="3"/>', chirik: '<circle cx="25" cy="19" r="6.5"/>',
    segol: '<circle cx="15" cy="11" r="6"/><circle cx="35" cy="11" r="6"/><circle cx="25" cy="27" r="6"/>'})[v.id] + '</svg>';

// All HTML below uses fixed lesson content. Only validated counts and booleans
// leave local storage. No child names or recordings are collected here.
export function startReading({ root, signal, progress, save, say, exit, fx }) {
  if (signal.aborted) return;
  const p = progressFor(progress);
  let round, step, index, replay, ready, helped, solved, onTap, guard, page = 0;
  const el = selector => root.querySelector(selector);
  const speak = keys => { if (!signal.aborted) return say(keys); };
  function record(field, id) {
    const x = p[field][id] ?? { tries: 0, first: 0 };
    p[field][id] = { tries: x.tries + 1, first: x.first + Number(!helped) };
    save(progressFor(p));
  }
  function paint(content, prompt, action) {
    page++;
    solved = false; helped = false; ready = false;
    guard = performance.now() + 325;
    const bars = round ? '<div class="rd-bars" role="progressbar" aria-label="Reading" aria-valuemin="1" aria-valuenow="' + (index + 1) + '" aria-valuemax="' + round.length + '">' +
      round.map((_, i) => '<i class="' + (i <= index ? 'rd-filled' : '') + '"></i>').join('') + '</div>' : '';
    root.innerHTML = '<div class="rd-nav">' +
      (round ? '<button data-do="menu" aria-label="Choose a vowel">' + icon('album') + '</button>' : '') +
      '<button data-do="replay" aria-label="Hear it again">' + icon('again') + '</button></div>' +
      '<div class="rd-wrap">' + bars + content + '</div>';
    root.scrollTop = 0;
    replay = () => speak(prompt);
    onTap = action;
    replay();
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button[data-do]');
    if (!b || b.disabled || !root.contains(b) || performance.now() < guard) return;
    guard = performance.now() + 210;
    const action = b.dataset.do;
    if (action === 'menu') { fx('tap'); menu(); }
    else if (action === 'replay') replay();
    else if (action === 'next') {
      if (!ready) return;
      fx('tap'); index++;
      if (index < round.length) activity(); else finish();
    } else onTap(action, b);
  }, { signal });

  function menu() {
    round = null; root.dataset.rd = 'menu';
    const rows = VOWELS.map(v => {
      const pair = WORDS.filter(w => w.vowel === v.id);
      const stickers = pair.map(w => '<span class="rd-sticker">' + art(w) +
        (p.words[w.id] ? icon('star') : '') + '</span>').join('');
      return '<button class="rd-path" data-do="' + v.id + '">' +
        he('א' + v.mark) + '<span class="rd-vowel">' + v.label + '<small>' + v.sound + '</small></span>' +
        '<span class="rd-stickers">' + stickers + '</span>' + icon('play') + '</button>';
    }).join('');
    paint('<p class="rd-kicker">Level 2</p><h2>First words</h2><div class="rd-routes">' + rows +
      '</div><button class="rd-hunt" data-do="hunt">' + icon('camera') +
      'Picture hunt<span>' + Object.keys(p.words).length + ' / 6</span></button>',
      'rd-start', action => { fx('tap'); round = readingRound(action); index = 0; activity(); });
  }
  const next = '<div class="rd-footer"><button data-do="next" aria-label="Next" disabled>' + icon('plane') + '</button></div>';
  function allowNext() {
    if (ready) return;
    ready = true;
    const b = el('[data-do="next"]');
    b.disabled = false; b.classList.add('rd-pulse');
    guard = performance.now() + 375;
  }
  function activity() {
    step = round[index];
    root.dataset.rd = step.kind;
    if (step.kind === 'blend') blend();
    else if (step.kind === 'build') build();
    else practice();
  }
  function blend() {
    const { v, target } = step;
    paint('<h2>' + v.label + '</h2>' +
      '<button class="rd-sound" data-do="vowel" aria-label="Hear ' + v.sound + '">' + mark(v) + v.sound + icon('again') + '</button>' +
      '<button class="rd-letter rd-pulse" data-do="blend"><b lang="he" dir="rtl">' + target.text +
        '<span aria-hidden="true" data-ink="' + target.text.replace(v.mark, '') + '"></span></b></button>' +
      '<p class="rd-help" aria-live="polite">Tap the letter</p>' + next,
      ['name-' + target.letter, 'rd-' + v.id, 'rd-tap'], (action, b) => {
        if (action === 'vowel') { speak('rd-' + v.sound); return; }
        b.classList.remove('rd-pulse'); b.classList.add('rd-lit');
        el('.rd-help').textContent = target.label;
        speak(target.key); allowNext();
      });
  }
  function build() {
    const { word: w } = step;
    let n = 0;
    paint('<h2>Sound it out</h2><div class="rd-model">' + art(w) + '<span>' + w.name + '</span></div>' +
      '<div class="rd-parts" dir="rtl">' +
      w.parts.map((part, i) => '<button data-do="part" data-index="' + i + '" ' +
        (i ? 'disabled' : 'class="rd-pulse"') + '>' + he(part) + '</button>').join('') + '</div>' +
      '<p class="rd-help">Start on the right</p>' + next,
      'rd-word', async (action, b) => {
        if (action === 'whole') { speak('rd-' + w.id); return; }
        const which = Number(b.dataset.index);
        if (which !== n) { speak('rd-' + w.sounds[which]); return; }
        n++; b.classList.remove('rd-pulse'); b.classList.add('rd-lit');
        if (n === 1) {
          const last = el('[data-index="1"]');
          last.disabled = false; last.classList.add('rd-pulse');
          el('.rd-help').textContent = '← Now the next part';
          speak('rd-' + w.sounds[0]);
        } else {
          const current = page;
          const parts = el('.rd-parts');
          parts.classList.add('rd-join');
          parts.querySelectorAll('button').forEach(part => { part.disabled = true; });
          el('.rd-help').textContent = '';
          speak(['rd-' + w.sounds[1], 'rd-' + w.id]);
          await new Promise(resolve => setTimeout(resolve, 560));
          if (current !== page || signal.aborted) return;
          parts.innerHTML = '<button class="rd-whole" data-do="whole">' + he(w.parts.join('')) + '</button>';
          parts.classList.remove('rd-join');
          el('.rd-help').textContent = 'Tap to hear it again';
          allowNext();
        }
      });
  }
  function practice() {
    const { word, choices, target } = step;
    const card = word ? '<button class="rd-read" data-do="hint" aria-label="Hear ' + word.parts.join('') + '">' +
      he(word.parts.join('')) + icon('again') + '</button>' : '';
    const prompt = word ? 'rd-picture' : ['rd-find', target.key];
    const options = choices.map((c, i) => '<button data-do="answer" data-index="' + i + '" ' +
      (word ? 'aria-label="' + c.name + '"' : '') + '>' + (word ? art(c) : he(c.text)) + '</button>').join('');
    paint('<h2>' + (word ? 'Pick the picture' : 'Find ' + target.label) + '</h2>' + card +
      '<div class="rd-choices">' + options + '</div><p class="rd-help" aria-live="polite"></p>' + next,
      prompt, (action, b) => {
        const sound = word ? 'rd-' + word.id : target.key;
        if (action === 'hint') { helped = true; speak(sound); return; }
        if (solved) { if (b.classList.contains('rd-lit')) speak(sound); return; }
        const choice = choices[Number(b.dataset.index)];
        if (choice !== (word || target)) {
          helped = true; fx('wrong'); b.classList.add('rd-faded'); b.disabled = true;
          el('.rd-help').textContent = 'Try again';
          speak(word ? ['rd-try', sound] : [choice.key, 'rd-find', sound]);
          return;
        }
        solved = true;
        record(word ? 'words' : 'blends', word ? word.id : step.v.id);
        fx('right'); b.classList.add('rd-lit');
        el('.rd-choices').classList.add('rd-solved');
        el('.rd-help').textContent = word ? word.name : target.label;
        replay = () => speak(sound);
        replay(); allowNext();
      });
  }
  function finish() {
    const awards = round.filter(s => s.kind === 'picture').map(s => s.word);
    round = null; root.dataset.rd = 'finish';
    paint('<p class="rd-kicker">Level 2</p><h2>Great reading!</h2><div class="rd-awards">' +
      awards.map(w => '<button data-do="' + w.id + '" aria-label="Hear ' + w.name + '">' + art(w) +
        he(w.parts.join('')) + icon('star') + '</button>').join('') +
      '</div><button data-do="menu" class="rd-hunt">' + icon('album') + 'Pick a vowel</button>' +
      '<button data-do="exit" class="rd-home">Back to Safari</button>', 'rd-done', action => {
        if (action === 'exit') exit(); else speak('rd-' + action);
      });
    fx('star');
  }
  menu();
}
