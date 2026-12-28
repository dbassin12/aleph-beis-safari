// A player chooses an animal, never a name or an account. The lion uses the original album key in app.js.
import { ORDER, found, isSolid, nextNew } from './brain.js?v=2';
import { LETTERS } from './letters.js';

const players = [
  ['first', '🦁', 'Lion'], ['penguin', '🐧', 'Penguin'], ['elephant', '🐘', 'Elephant'], ['monkey', '🐵', 'Monkey'],
  ['owl', '🦉', 'Owl'], ['tiger', '🐯', 'Tiger'], ['fox', '🦊', 'Fox'], ['whale', '🐳', 'Whale'],
  ['giraffe', '🦒', 'Giraffe'], ['bear', '🐻', 'Bear'], ['zebra', '🦓', 'Zebra'], ['tortoise', '🐢', 'Tortoise'],
  ['horse', '🐴', 'Horse'], ['hippo', '🦛', 'Hippo'], ['shark', '🦈', 'Shark'], ['wolf', '🐺', 'Wolf'],
].map(([id, avatar, label]) => ({ id, avatar, label }));
const validPlayer = id => players.some(p => p.id === id);
const key = 'aleph-beis-safari:players';
const extraKey = id => 'aleph-beis-safari:extras:' + id;
const temporary = new Map();
function read(k) {
  try { return JSON.parse(temporary.get(k) ?? localStorage.getItem(k)); } catch { return null; }
}
function write(k, value) {
  const json = JSON.stringify(value);
  try { localStorage.setItem(k, json); temporary.delete(k); }
  catch { temporary.set(k, json); }
}
const list = x => Array.isArray(x) ? x : [];
const object = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const unique = xs => [...new Set(xs)];
const known = xs => unique(list(xs).filter(x => ORDER.includes(x)));
const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
// Pin the active animal in this tab. Changing player in another tab must not redirect an in-progress photo.
let current;
export function active() {
  if (!current) { const id = read(key)?.active; current = validPlayer(id) ? id : 'first'; }
  return current;
}
export const profile = () => ({ ...players.find(p => p.id === active()) });
function roster() {
  return unique(['first', ...list(read(key)?.ids).filter(validPlayer), active()]);
}
export function choosePlayer(id) {
  if (!validPlayer(id)) return false;
  const ids = unique([...roster(), id]);
  current = id;
  write(key, { ids, active: id });
  return true;
}

function clean(data) {
  const x = object(data), stats = {};
  for (const id of ORDER) {
    const row = x.stats?.[id];
    if (!count(row?.tries)) continue;
    const mixed = {};
    for (const other of ORDER) if (other !== id && count(row.mixed?.[other])) mixed[other] = row.mixed[other];
    stats[id] = { tries: row.tries, alone: Math.min(row.tries, count(row.alone)), mixed };
  }
  return { ...x, guided: x.guided !== false, focus: known(x.focus).slice(0, 5), reading: object(x.reading),
    missions: list(x.missions).filter(m => m && Array.isArray(m.ids)).map(m => ({ ...m, ids: m.ids.filter(id => ORDER.includes(id)) })),
    stats };
}
export const extras = () => clean(read(extraKey(active())));
export function update(patch) {
  const next = clean({ ...extras(), ...patch });
  write(extraKey(active()), next);
  return next;
}
export function logAnswer({ id, wrong, hinted }) {
  if (!ORDER.includes(id)) return;
  const { stats } = extras(), answers = known(wrong).filter(other => other !== id);
  const row = stats[id] ??= { tries: 0, alone: 0, mixed: {} };
  row.tries++;
  if (!answers.length && !hinted) row.alone++;
  // Count each mix-up once per prompt, even if a child taps the same card repeatedly.
  for (const other of answers) row.mixed[other] = (row.mixed[other] ?? 0) + 1;
  update({ stats });
}

// Use existing star scores even if the album predates the first-try statistics.
export function report(state, stats = extras().stats) {
  const photos = found(state), stars = photos.filter(id => isSolid(state, id));
  const pairs = new Map();
  let tries = 0, alone = 0;
  for (const [id, row] of Object.entries(stats)) {
    tries += row.tries; alone += row.alone;
    for (const [other, n] of Object.entries(row.mixed)) {
      const key = [id, other].sort().join('/');
      if (!pairs.has(key)) pairs.set(key, { id, other, n: 0 });
      pairs.get(key).n += n;
    }
  }
  const mixed = [...pairs.values()].sort((a, b) => b.n - a.n).slice(0, 3);
  const difficulty = id => {
    const row = stats[id];
    return state.got[id].s + (row ? row.alone / row.tries : 0.5);
  };
  const developing = photos.filter(id => !isSolid(state, id)).sort((a, b) => difficulty(a) - difficulty(b));
  const review = stars.slice().sort((a, b) => state.got[a].at - state.got[b].at);
  const suggested = known([...developing, nextNew(state), ...review, ...ORDER]).slice(0, 3);
  return { photos, stars, tries, alone, mixed, suggested };
}

const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const letter = id => `<bdi lang="he" dir="rtl">${LETTERS[id].ch}</bdi>`;
const playerFace = p => `<span class="fa-face" aria-hidden="true">${p.avatar}</span>`;
const storageNotice = () => temporary.size ? 'Storage is unavailable. New progress lasts until you close or reload this tab.' : 'Each player’s progress stays in this browser.';
function profiles(root, adding) {
  const ids = roster(), rosterCards = adding ? players.filter(p => !ids.includes(p.id)) : ids.map(id => players.find(p => p.id === id));
  root.innerHTML = `<div class="fa-profiles">
    <h2>${adding ? 'Pick your animal' : 'Who’s playing?'}</h2>
    <p>${adding ? 'Your animal gets its own photo album.' : 'Choose your animal to play.'}</p>
    <div class="fa-players">
      ${rosterCards.map(p => `<button data-player="${p.id}" aria-pressed="${p.id === active()}" aria-label="${p.label}">
        ${playerFace(p)}${p.label}${p.id === active() ? '<span class="fa-tick" aria-hidden="true">✓</span>' : ''}</button>`).join('')}
      ${!adding && ids.length < players.length ? '<button data-action="add"><span class="fa-face" aria-hidden="true">+</span>Add player</button>' : ''}
    </div>
    ${adding ? '<button class="link" data-action="players">Back to players</button>' : ''}
    <p class="fa-quiet">${storageNotice()}</p>
    </div>`;
}

function dashboard(root, state, readingSummary) {
  const p = profile(), { stats, missions, guided } = extras();
  const { photos, stars, tries, alone, mixed, suggested } = report(state, stats);
  const marks = list => list.map(id => `<span class="fa-glyph" title="${LETTERS[id].name}">${letter(id)}</span>`).join('');
  root.innerHTML = `<div class="fa-dash">
    <header class="fa-heading">
      ${playerFace(p)}<div><p>For grown-ups</p><h2>${p.label}’s safari</h2></div>
      <button class="link" data-action="players">Switch player</button>
    </header>
    <div class="fa-totals">
      <div><strong>${icon('camera')}${photos.length}</strong>Photos</div>
      <div><strong>${icon('star')}${stars.length}</strong>Mastered</div>
      <div><strong><span class="fa-medal" aria-hidden="true">🏅</span>${missions.length}</strong>Badges</div>
    </div>
    <div class="fa-jumps">
      <button class="link" data-action="practice">Practice letters ↓</button>
      <button class="link" data-action="options">Settings ↓</button>
    </div>
    <div class="fa-columns">
      <div class="fa-notes">
        <h3>Letter progress</h3>
        ${stars.length ? `<div class="fa-marks" lang="he" dir="rtl">${marks(stars)}</div>` : ''}
        <p>${stars.length ? 'Each gold letter has a star.' : 'A letter earns a star after about three correct first tries without help.'}</p>
        ${tries ? `<p><b>${alone} of ${tries}</b> correct on the first try without a hint.</p>` : ''}
        ${mixed.length ? `<h4>Common mix-ups</h4><p>Tap a pair to select it for practice.</p>
          ${mixed.map(({ id, other, n }) => `<button class="fa-pair" data-pair="${id} ${other}"
            aria-label="Select ${LETTERS[id].name} and ${LETTERS[other].name}, mixed up ${n} ${n === 1 ? 'time' : 'times'}">
            ${marks([id, other])}<span>${LETTERS[id].name} and ${LETTERS[other].name}</span><b>${n}×</b>
          </button>`).join('')}` : ''}
        <h3>Reading</h3><p class="fa-reading"></p>
        ${missions.length ? `<h3>Latest badges</h3>${missions.slice(-3).reverse().map(m => `<div class="fa-badge"><span aria-label="Badge">🏅</span>
          ${m.ids.slice(0,3).map(id => `<img alt="${LETTERS[id].en}" src="img/${id}-s.webp">`).join('')}
          <div dir="rtl">${m.ids.slice(0,3).map(letter).join(' ')}</div></div>`).join('')}` : ''}
      </div>
      <div class="fa-practice">
        <h3>Practice letters</h3>
        <p>Pick 1–5, even ones with photos. The red plane at home plays all letters.</p>
        <button data-action="suggest" class="fa-suggest">Use suggestions <span lang="he" dir="rtl">${suggested.map(letter).join(' ')}</span></button>
        <div class="fa-grid" dir="rtl">${ORDER.map(id => `<button data-letter="${id}" title="${LETTERS[id].name}" aria-label="${LETTERS[id].name}">${letter(id)}</button>`).join('')}</div>
        <div class="fa-actions"><span role="status"></span><button class="link" data-action="clear">Clear</button></div>
        <button class="fa-start" data-action="start">${icon('plane')}<span>Start practice</span></button>
      </div>
    </div>
    <button class="fa-guided" data-action="guided" role="switch" aria-checked="${guided}">
      <span><b>Guided mode</b>Show and say each new letter before asking for it.</span><span aria-hidden="true"></span>
    </button>
    <button data-action="settings" class="fa-settings">Settings, pronunciation &amp; credits <span aria-hidden="true">›</span></button>
    <p class="fa-quiet">${storageNotice()}</p>
    </div>`;
  root.querySelector('.fa-reading').textContent = readingSummary || 'Try a first vowel from the home screen.';
  paintFocus(root);
}
function paintFocus(root) {
  const { focus } = extras();
  for (const button of root.querySelectorAll('[data-letter]')) {
    const selected = focus.includes(button.dataset.letter);
    button.setAttribute('aria-pressed', selected);
    button.disabled = focus.length === 5 && !selected;
  }
  root.querySelector('[role=status]').textContent = focus.length === 5 ? '5 picked. Tap one to remove.' : `${focus.length} of 5 picked`;
  root.querySelector('[data-action=clear]').disabled = !focus.length;
  root.querySelector('[data-action=start]').disabled = !focus.length;
}

export function showFamily({ root, signal, state, mode, onSwitch, onStart, onSettings, readingSummary, onReadingGuide }) {
  function render(page) {
    if (page === 'dashboard') {
      dashboard(root, state, readingSummary);
      onReadingGuide?.(root.querySelector('.fa-reading'));
    }
    else profiles(root, page === 'add');
    root.scrollTop = 0;
  }
  render(mode);
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { action, player, letter, pair } = button.dataset;
    if (player && choosePlayer(player)) { onSwitch(); return; }
    if (action === 'players' || action === 'add') { render(action); return; }
    if (pair || action === 'practice' || action === 'options') {
      if (pair) { update({ focus: pair.split(' ') }); paintFocus(root); }
      root.querySelector(action === 'options' ? '.fa-guided' : '.fa-practice').scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'settings') { onSettings(); return; }
    if (action === 'start') { onStart(); return; }
    const { focus, guided } = extras();
    if (action === 'guided') { update({ guided: !guided }); button.setAttribute('aria-checked', !guided); return; }
    if (action === 'suggest') update({ focus: report(state).suggested });
    else if (action === 'clear') update({ focus: [] });
    else if (letter) update({ focus: focus.includes(letter) ? focus.filter(id => id !== letter) : [...focus, letter] });
    else return;
    paintFocus(root);
  }, { signal });
}
