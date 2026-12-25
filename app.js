// Runs the game: which screen is showing, what the narrator says, and what each tap does.
//   home -> trip (find the letter, fly there) -> shoot (blurry hint, take the picture) -> reveal (the word and one true thing)
//        -> check, once or twice (which letter was that?) -> the next trip
import { LETTERS } from './letters.js';
import { ORDER, fresh, revive, merge, found, isSolid, next, record, cheer } from './brain.js';
import { parts } from './lines.js';
import { loadIndex, fetchBank, prepare, unlock, pause, say, hush, seconds, takes, label, fx, engine } from './sound.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const never = new Promise(() => {});
const nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
const any = (list) => list[Math.floor(Math.random() * list.length)];

// ---------- what is remembered: on this phone at once, and in the owner's Claude account, so a new phone or a cleared browser doesn't lose it ----------
const KEY = 'aleph-beis-safari';
let state = fresh(), account = null, unsent = false, sending = false;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: the account's copy will have to do */ } };
const save = () => { keep(); unsent = true; send(); };
async function send() { // one at a time; anything that happens meanwhile goes in the next one
  if (!account || sending || !unsent) return;
  sending = true; unsent = false; let ok = true;
  try { await account.set(state); } catch { ok = false; unsent = true; } // the next save tries again
  sending = false; if (ok) send();
}
/** Brings back what this phone remembers. False if that is nothing. */
function recall(kept) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing saved, or not readable */ }
  state = revive(saved ?? kept?.state); return Boolean(saved ?? kept?.state);
}
/** Links up with the account's copy, if this page has one, and stays linked. Resolves at its first answer, which may never come. */
async function link() {
  const db = await window.claude?.use?.('db'); if (!db) return;
  const doc = db.doc('game/player');
  await new Promise((answered) => {
    doc.onSnapshot((snap) => {
      const theirs = snap.exists ? revive(snap.data()) : fresh(), joined = merge(state, theirs), news = joined !== state;
      state = joined;
      if (news) { keep(); if (globe) { pins(); badge(); } }
      if (!account && !snap.metadata.fromCache) { account = doc; unsent = JSON.stringify(revive(state)) !== JSON.stringify(theirs); send(); }
      answered();
    }, () => { account = null; answered(); });
  });
}

// ---------- the names: each has a few recordings, and a grown-up can pick another one ----------
const take = (what) => { const all = takes(what), picked = state.voice.takes[what]; return all.includes(picked) ? picked : all[0]; };
const line = (key) => parts(key, take);
const called = (id) => label(`name-${id}`, take(`name-${id}`)) ?? LETTERS[id].name;

// ---------- pictures: fetched once, then kept ----------
const pictures = new Map();
function picture(path) {
  if (!pictures.has(path)) {
    const p = fetch(path).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.blob(); }).then(toImage);
    p.catch(() => pictures.delete(path)); pictures.set(path, p);
  }
  return pictures.get(path);
}
async function toImage(blob) { const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode(); return img; }
const big = (id) => picture(`img/${id}.webp`), small = (id) => picture(`img/${id}-s.webp`);
/** Keeps trying, so a dropped connection only means a wait. */
async function surely(get) { for (let wait = 700; ; wait = Math.min(6000, wait * 1.7)) { try { return await get(); } catch { await nap(wait); } } }

// ---------- touch: a small child presses slowly and slides, so a press counts if the finger lifts anywhere near ----------
function press(el, fn, signal) {
  let id = null; const opt = { signal };
  const up = () => { id = null; el.classList.remove('down'); };
  el.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; el.classList.add('down'); }, opt); // the newest finger counts, in case the phone lost track of the last one
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return; up();
    const r = el.getBoundingClientRect(), slop = 26;
    if (e.clientX > r.left - slop && e.clientX < r.right + slop && e.clientY > r.top - slop && e.clientY < r.bottom + slop) fn(e);
  }, opt);
  el.addEventListener('pointercancel', up, opt);
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') up(); }, opt);
  el.addEventListener('click', (e) => { if (e.detail === 0) fn(e); }, opt); // keyboard and screen readers
  signal?.addEventListener('abort', up);
}
for (const kind of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(kind, unlock, true);
addEventListener('contextmenu', (e) => { if (!e.target.closest('#about')) e.preventDefault(); });

// ---------- scenes: leaving one stops everything it was waiting for ----------
let scene = null, replay = null, globe = null;
function enter(name) {
  scene?.end(); hush();
  const off = new AbortController(), timers = new Set(); let nag = 0;
  const gone = () => off.signal.aborted;
  const me = scene = {
    end() { off.abort(); timers.forEach(clearTimeout); nag++; me.close?.(); },
    tap: (el, fn) => press(el, fn, off.signal),
    say: (key, after) => (gone() ? never : say(line(key), after)),
    wait: (ms) => (gone() ? never : new Promise((r) => { timers.add(setTimeout(r, ms)); })),
    live: (p) => new Promise((r) => { p.then((v) => { if (!gone()) r(v); }); }),
    /** If nobody does anything, repeats itself after 7, 11 and 18 seconds, then stops. */
    async remind(fn) { const mine = ++nag; for (const [i, s] of [7, 11, 18].entries()) { await me.wait(s * 1000); if (mine !== nag) return; await fn(i); if (mine !== nag) return; } },
    /** Stops the reminders. What it returns tells `moved` whether anything has happened since. */
    still: () => ++nag,
    moved: (then) => nag !== then,
  };
  replay = null; document.body.dataset.scene = name; globe.run(['home', 'trip', 'party'].includes(name));
  badge(); return me;
}
function badge() { const n = found(state).length; $('#album-open b').textContent = n || ''; $('#album-open').classList.toggle('none', !n); }
/** Every letter at its spot on the globe, as a picture once it has been taken. */
function pins() { for (const id of ORDER) { const { at, ch } = LETTERS[id]; globe.pin(id, at, ch); if (state.got[id]) small(id).then((pic) => { if (state.got[id]) globe.pin(id, at, ch, pic); }, () => {}); } }
const blades = $('#blades');
async function shut(me) { blades.classList.add('shut'); await me.wait(calm ? 0 : 230); }
const open = () => requestAnimationFrame(() => requestAnimationFrame(() => blades.classList.remove('shut')));

function mount(id) {
  const b = document.createElement('button'); b.className = 'mount'; b.dataset.id = id; b.setAttribute('aria-label', LETTERS[id].name);
  b.innerHTML = '<span class="win"><span class="ch" lang="he"></span></span>'; b.querySelector('.ch').textContent = LETTERS[id].ch;
  return b;
}
const STAR = '<svg class="star" aria-hidden="true"><use href="#i-star"/></svg>';
/** Turns a mount into its picture, with the letter kept in the corner. */
function develop(card, id, img) {
  const win = card.querySelector('.win'), pic = new Image(); pic.src = img.src; pic.alt = ''; pic.draggable = false;
  const tag = document.createElement('span'); tag.className = 'tag'; tag.lang = 'he'; tag.textContent = LETTERS[id].ch; win.replaceChildren(pic, tag);
}

// ---------- the film: one picture in the camera, aimed at a spot (x, y) and zoomed ----------
const film = { el: $('#film'), pane: $('#pane'), img: null, at: [0.5, 0.5, 1], w: 1, h: 1, slide: null };
function load(img) {
  film.img = img; $('#photo').src = img.src; fit();
  let from = img; // shrink it to almost nothing and back up: a soft blur that costs the phone nothing while it moves
  for (const w of [310, 90, 26, 52, 104, 208]) {
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round((w * img.naturalHeight) / img.naturalWidth);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, c.width, c.height); from = c;
  }
  const blur = $('#blur'); blur.width = from.width; blur.height = from.height; blur.getContext('2d').drawImage(from, 0, 0);
}
function fit() {
  if (!film.img) return;
  const W = film.pane.clientWidth, H = film.pane.clientHeight, s = Math.max(W / film.img.naturalWidth, H / film.img.naturalHeight);
  film.w = film.img.naturalWidth * s; film.h = film.img.naturalHeight * s; film.el.style.width = `${film.w}px`; film.el.style.height = `${film.h}px`;
}
function spot([x, y, z]) {
  const W = film.pane.clientWidth, H = film.pane.clientHeight, w = film.w * z, h = film.h * z, hold = (v, min) => Math.min(0, Math.max(min, v));
  return `translate(${hold(W / 2 - x * w, W - w).toFixed(1)}px, ${hold(H / 2 - y * h, H - h).toFixed(1)}px) scale(${z})`;
}
function aim(at, ms = 0) {
  film.slide?.cancel(); film.slide = null; film.at = at;
  film.el.style.transition = ms && !calm ? `transform ${ms}ms cubic-bezier(.4, 0, .2, 1)` : 'none'; film.el.style.transform = spot(at);
}
const whole = (id, end = 0) => { const W = film.pane.clientWidth; return [(LETTERS[id].pan[end] * (film.w - W) + W / 2) / film.w, 0.42, 1]; };
function drift(id) {
  aim(whole(id)); if (calm) return;
  film.slide = film.el.animate([{ transform: spot(whole(id)) }, { transform: spot([...whole(id, 1).slice(0, 2), 1.05]) }], { duration: 13000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
}
new ResizeObserver(() => { if (!film.img) return; fit(); if (film.slide) drift(film.showing); else aim(film.at); }).observe(film.pane);

// ---------- what comes next ----------
let now = null; // the question under way, so the album can go back to it
const play = (step) => (step.kind === 'trip' ? trip(step) : check(step));
function go(wish = null) {
  if (!wish) { const [kind, after] = cheer(state); if (kind) { state = after; save(); party(kind); return; } }
  now = next(state, { wish }); prepare('general', ...now.options);
  if (now.kind === 'trip') { big(now.id).catch(() => {}); small(now.id).catch(() => {}); } else now.options.filter((o) => state.got[o]).forEach((o) => small(o).catch(() => {}));
  play(now);
}
const resume = () => (now ? play(now) : go());

// ---------- home ----------
function home() {
  const me = enter('home'), start = $('#start'); let begun = false;
  globe.show('home', { spin: true, pins: 'all' }); start.classList.add('ready'); $('#first').hidden = state.voice.at > 0; $('#tagline').hidden = !$('#first').hidden;
  me.tap($('#first'), () => { fx('tap'); names(home); });
  me.tap(start, async () => {
    fx('tap'); if (begun) { go(); return; }
    begun = true; start.classList.remove('ready'); await me.say(found(state).length ? 'g-back' : 'g-hello', 0.1); go();
  });
}

// ---------- trip: find the letter, then fly ----------
function trip(step) {
  const { id, options } = step, L = LETTERS[id], me = enter('trip'), wrong = []; let over = false;
  globe.show('ask'); globe.clearTrail(); globe.drop(null); open();
  $('#ask').textContent = `Find ${called(id)}`; $('#ask').style.opacity = 1; $('#where').textContent = L.place; $('#where').classList.remove('on');
  const cards = $('#cards'); cards.className = ''; cards.replaceChildren(...options.map(mount));
  const ask = (after) => me.say(`ask-${id}`, after), right = cards.querySelector(`[data-id=${id}]`);
  const nag = (times) => { if (times) nudge(right); return ask(); };
  replay = () => { if (over) return; me.still(); ask().then(() => me.remind(nag)); };
  for (const card of cards.children) me.tap(card, () => pick(card.dataset.id, card));
  ask(0.55).then(() => me.remind(nag));

  async function pick(o, card) {
    if (over) return; const mine = me.still();
    if (o !== id) {
      if (!wrong.includes(o)) wrong.push(o);
      fx('wrong'); card.classList.add('out'); await me.say(`thats-${o}`, 0.12); if (me.moved(mine)) return; await ask(0.12); if (!me.moved(mine)) me.remind(nag); return;
    }
    over = true; fx('right'); card.classList.add('yes'); cards.classList.add('fly'); $('#ask').style.opacity = 0;
    const secs = Math.max(3.4, seconds(line(`go-${id}`)) + 0.5);
    me.say(`go-${id}`, 0.4); await me.wait(calm ? 0 : 450);
    const land = me.close = engine(), flight = globe.fly(L.at, secs);
    me.tap($('#trip'), flight.skip); me.wait(secs * 520).then(() => $('#where').classList.add('on'));
    await me.live(flight.done);
    land(); fx('pin'); $('#where').classList.add('on'); globe.pin(id, L.at, L.ch); globe.drop(id);
    await me.live(Promise.all([surely(() => big(id)), me.wait(900)]));
    await shut(me); shoot(step, wrong);
  }
}
function nudge(card) { card.classList.remove('nudge'); void card.offsetWidth; card.classList.add('nudge'); }

// ---------- shoot: a blurry close-up and a hint, then the picture ----------
async function shoot(step, wrong) {
  const { id } = step, L = LETTERS[id], me = enter('shoot'), shutter = $('#shutter'); let taken = false;
  $('#shot').classList.remove('sharp'); $('#clue').textContent = L.clue; shutter.classList.remove('ready');
  load(await me.live(surely(() => big(id)))); const [x, y, z] = L.look; aim([x, y, z * 1.15]); open();
  const clue = async (after) => { await me.say(`clue-${id}`, after); shutter.classList.add('ready'); };
  const nag = () => me.say('g-shoot');
  replay = () => { if (taken) return; me.still(); clue().then(() => me.remind(nag)); };
  me.tap(shutter, take); me.tap(film.pane, take);
  await clue(0.35); if (found(state).length < 2) await me.say('g-shoot', 0.25); me.remind(nag);

  async function take() {
    if (taken) return; taken = true; me.still(); hush(); shutter.classList.remove('ready');
    fx('focus'); $('#shot').classList.add('sharp'); aim([x, y, z], 500); await me.wait(1050);
    aim(whole(id), 900); await me.wait(980);
    fx('shutter'); state = record(state, { kind: 'trip', id, wrong }); now = null; save();
    reveal(id);
  }
}

// ---------- reveal: the word, the animal, one true thing ----------
function write(id) {
  const L = LETTERS[id], [before, letter, after] = L.word, b = document.createElement('b'); b.textContent = letter;
  $('#tile .ch').textContent = L.ch; $('#word').replaceChildren(before, b, after); $('#en').textContent = L.en; $('#spot').textContent = L.place; $('#photo').alt = L.en;
  for (const el of [$('#tile'), $('#word')]) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  film.showing = id;
}
function reveal(id, back = null) {
  const L = LETTERS[id], me = enter('reveal'), onward = $('#onward');
  write(id); drift(id); open(); onward.classList.remove('ready'); onward.querySelector('use').setAttribute('href', back ? '#i-album' : '#i-plane');
  $('#flash').animate([{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: back ? 1 : 560, easing: 'ease-out' });
  small(id).then((img) => { globe.pin(id, L.at, L.ch, img); }, () => {});
  const ready = () => { onward.classList.add('ready'); me.remind(() => (back ? undefined : me.say('g-plane'))); };
  const tell = (after) => { me.still(); return me.say(`fact-${id}`, after).then(ready); }, name = () => { me.still(); return me.say(`pair-${id}`).then(ready); };
  replay = () => tell(); me.tap($('#tile'), name); me.tap($('#word'), name); me.tap(film.pane, name);
  me.tap(onward, () => { fx('tap'); if (back) back(); else go(); });
  if (back) { me.say(`pair-${id}`, 0.1).then(() => tell(0.35)); return; }
  const n = found(state).length;
  me.say(`fact-${id}`, 0.5).then(async () => { onward.classList.add('ready'); if (n < 3) await me.say('g-plane', 0.3); else if (n % 3 === 0) await me.say(any(['g-good4', 'g-good5']), 0.2); ready(); });
}

// ---------- check: which one was it? ----------
function check(step) {
  const { id, options } = step, me = enter('check'), slides = $('#slides'), wrong = []; let over = false;
  open(); $('#which').textContent = `Where’s ${called(id)}?`; slides.replaceChildren(...options.map(mount)); slides.dataset.n = options.length;
  for (const card of slides.children) { if (isSolid(state, card.dataset.id)) card.insertAdjacentHTML('beforeend', STAR); me.tap(card, () => pick(card.dataset.id, card)); }
  const ask = (after) => me.say(`where-${id}`, after), right = slides.querySelector(`[data-id=${id}]`);
  const nag = (times) => { if (times) nudge(right); return ask(); };
  replay = () => { if (over) return; me.still(); ask().then(() => me.remind(nag)); };
  (state.sinceTrip === 0 ? me.say('g-check', 0.3).then(() => ask(0.1)) : ask(0.4)).then(() => me.remind(nag));

  async function pick(o, card) {
    if (over) return; const mine = me.still();
    if (o !== id) {
      if (!wrong.includes(o)) wrong.push(o);
      fx('wrong'); const said = me.say(`thats-${o}`, 0.2);
      if (!card.classList.contains('out')) { // its picture shows which letter that one is, then it turns back over
        card.classList.add('out', 'shown'); const back = state.got[o] ? await me.live(flip(card, o, me)) : null;
        await Promise.race([said, me.wait(2500)]); if (back) await me.live(back()); card.classList.remove('shown');
      } else await said;
      if (me.moved(mine)) return; await ask(0.15); if (!me.moved(mine)) me.remind(nag); return;
    }
    over = true; fx('right'); card.classList.add('yes'); for (const c of slides.children) if (c !== card) c.classList.add('fade');
    const had = isSolid(state, id); state = record(state, { kind: 'check', id, wrong }); now = null; save();
    flip(card, id, me); me.wait(300).then(() => me.tap($('#check'), () => go()));
    await me.say(`pair-${id}`, 0.3);
    if (!had && isSolid(state, id)) { card.insertAdjacentHTML('beforeend', STAR); card.lastElementChild.classList.add('new'); fx('star'); await me.wait(1100); }
    else if (!wrong.length && Math.random() < 0.4) await me.say(any(['g-good1', 'g-good2', 'g-good3', 'g-good6']), 0.1);
    else await me.wait(450);
    go();
  }
}
/** Flips a card over to its picture. Resolves to a function that flips it back. */
async function flip(card, id, me) {
  const img = await small(id).catch(() => null); if (!img) return null;
  const front = [...card.querySelector('.win').childNodes], half = (from, to, ms, ease) => (calm ? null : card.animate([{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], { duration: ms, easing: ease }).finished);
  const turn = async (change) => { fx('flip'); await half(1, 0, 130, 'ease-in'); change(); await half(0, 1, 170, 'ease-out'); };
  await me.live(Promise.resolve(turn(() => develop(card, id, img))));
  return () => turn(() => card.querySelector('.win').replaceChildren(...front));
}

// ---------- cheering, the slideshow, the album ----------
const CHEER = { five: '5 pictures!', ten: '10 pictures!', twenty: '20 pictures!', main: 'The whole Aleph Beis!', all: 'Every single letter!' };
async function party(kind) {
  const me = enter('party'), on = $('#cheered'), leave = () => (kind === 'all' ? slideshow(() => go()) : go());
  globe.clearTrail(); globe.drop(null); globe.show('party', { spin: true }); open(); on.classList.remove('ready'); $('#cheer').textContent = CHEER[kind];
  me.tap(on, () => { fx('tap'); leave(); }); replay = () => me.say(`g-${kind}`);
  fx('big'); await me.say(`g-${kind}`, 0.9); if (kind === 'all') { leave(); return; } on.classList.add('ready');
}
async function slideshow(back) {
  const list = found(state), me = enter('reveal'); let jump = null;
  document.body.classList.add('showing'); me.close = () => document.body.classList.remove('showing');
  me.tap($('#shot'), () => jump?.()); me.tap($('#close'), back);
  for (const [i, id] of list.entries()) {
    prepare(id, ...list.slice(i + 1, i + 2)); if (list[i + 1]) big(list[i + 1]).catch(() => {});
    load(await me.live(surely(() => big(id)))); write(id); drift(id); fx('flip'); open();
    await Promise.race([(i ? Promise.resolve() : me.say('g-show', 0.2)).then(() => me.say(`pair-${id}`, 0.4)).then(() => me.wait(800)), new Promise((r) => { jump = r; })]);
  }
  back();
}
function album(from = resume) {
  const me = enter('album'), have = found(state), here = () => album(from);
  open(); $('#album').scrollTop = album.scroll ?? 0; me.close = () => { album.scroll = $('#album').scrollTop; };
  $('#count').textContent = `${have.length} of ${ORDER.length}`; $('#hint').hidden = have.length === ORDER.length; $('#show').disabled = !have.length;
  $('#grid').replaceChildren(...ORDER.map((id) => {
    const card = mount(id);
    if (state.got[id]) { small(id).then((img) => develop(card, id, img), () => {}); if (isSolid(state, id)) card.insertAdjacentHTML('beforeend', STAR); me.tap(card, () => { fx('tap'); look(id, here); }); }
    else { card.classList.add('none'); card.setAttribute('aria-label', `Fly to ${LETTERS[id].name}`); me.tap(card, () => { fx('tap'); go(id); }); }
    return card;
  }));
  me.tap($('#close'), () => { fx('tap'); from(); }); me.tap($('#show'), () => slideshow(here)); me.tap($('#about-open'), () => about(here));
}
async function look(id, back) { prepare(id); const me = scene, img = await me.live(surely(() => big(id))); document.body.dataset.scene = 'reveal'; load(img); reveal(id, back); }
function about(back) {
  const me = enter('about'), reset = $('#reset'); let sure = false;
  $('#about').scrollTop = 0; reset.textContent = 'Start over'; me.tap($('#close'), back); me.tap($('#names-open'), () => { fx('tap'); names(() => about(back)); });
  $('#kept').textContent = account ? 'The pictures are saved with your Claude account, so they follow you to another phone or tablet.' : `The pictures are saved on this phone only.${navigator.standalone === false ? ' On an iPhone, add the game to your Home Screen and play it from there: Safari can clear a web page’s pictures after a week without a visit.' : ''}`;
  me.tap(reset, () => {
    if (!sure) { sure = true; reset.textContent = 'Tap again to erase the pictures'; return; }
    state = fresh(Date.now(), state.voice); save(); now = null; pins(); home();
  });
  if ($('#credits').childElementCount) return;
  $('#credits').append(...ORDER.map((id) => {
    const [who, license, licenseUrl, page] = LETTERS[id].credit, li = document.createElement('li'), pic = new Image(), text = document.createElement('div');
    const link = (words, url) => { const a = document.createElement('a'); a.href = url; a.textContent = words; return a; };
    pic.alt = ''; pic.loading = 'lazy'; pic.src = `img/${id}-s.webp`;
    text.append(link(LETTERS[id].en, page), `, by ${who}. `, licenseUrl ? link(license, licenseUrl) : license); li.append(pic, text); return li;
  }));
}

/** Every name, one after another or one at a time, with a button to swap in another recording. What it's left on is what the game says. */
function names(back) {
  const me = enter('names'), page = $('#names'), run = $('#run'), rows = []; let turn = 0, at = 0;
  const idle = (words) => { turn++; hush(); run.textContent = words; };
  const hear = (i) => {
    const { li, id, what } = rows[i]; for (const r of rows) r.li.classList.toggle('on', r.li === li);
    prepare(id); at = i + 1; page.scrollTo({ top: li.offsetTop - (page.clientHeight - li.offsetHeight) / 2, behavior: calm ? 'auto' : 'smooth' }); return me.say(`${what}-${take(what)}`);
  };
  const add = (list, what, id, who, tile, words, lang) => {
    const li = document.createElement('li'), i = rows.length, all = takes(what); li.innerHTML = '<button class="hear"><span class="tile"></span><b></b><small></small></button><button class="swap">Change</button>';
    const [play, swap] = li.children, write = () => { play.children[1].textContent = words(); play.children[2].textContent = `${all.indexOf(take(what)) + 1} of ${all.length}`; };
    play.children[0].append(tile); play.children[1].lang = lang; swap.hidden = all.length < 2; swap.setAttribute('aria-label', `Change ${who}`); write();
    me.tap(play, () => { idle('Keep going'); hear(i); });
    me.tap(swap, () => {
      const next = all[(all.indexOf(take(what)) + 1) % all.length];
      state = { ...state, voice: { at: Date.now(), takes: { ...state.voice.takes, [what]: next } } }; save(); write(); idle('Keep going'); hear(i);
    });
    rows.push({ li, id, what }); list.append(li);
  };
  $('#letters').replaceChildren(); $('#animals').replaceChildren(); page.scrollTop = 0; run.textContent = 'Play them all';
  for (const id of ORDER) add($('#letters'), `name-${id}`, id, LETTERS[id].name, LETTERS[id].ch, () => called(id), 'en');
  for (const id of ORDER) { const pic = new Image(); pic.alt = LETTERS[id].en; pic.loading = 'lazy'; pic.src = `img/${id}-s.webp`; add($('#animals'), `animal-${id}`, id, LETTERS[id].en, pic, () => LETTERS[id].word.join(''), 'he'); }
  me.tap(run, async () => {
    if (run.textContent === 'Stop') { idle('Keep going'); return; }
    if (at >= rows.length) at = 0; idle('Stop'); const mine = turn;
    while (at < rows.length) { prepare(rows[Math.min(at + 1, rows.length - 1)].id); await hear(at); await me.wait(650); if (mine !== turn) return; }
    idle('Play them all');
  });
  me.tap($('#close'), () => { fx('tap'); back(); });
  me.close = () => { if (!state.voice.at) { state = { ...state, voice: { ...state.voice, at: Date.now() } }; save(); } };
}

// ---------- the corner buttons ----------
press($('#album-open'), () => { fx('tap'); album(document.body.dataset.scene === 'home' ? home : resume); });
press($('#again'), () => replay?.());
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); globe?.run(false); } else { if (scene) unlock(); globe?.run(['home', 'trip', 'party'].includes(document.body.dataset.scene)); } });

// ---------- opening: fetch what the first minute needs, with the red button filling up as it comes ----------
/** Where the words above the globe end and the buttons below it begin, in pixels, for the scenes that have both. */
function room(frame) {
  const [above, below] = { home: [$('#first').hidden ? $('#tagline') : $('#first')], ask: [$('#ask'), $('#cards')], party: [$('#cheer'), $('#cheered')] }[frame] ?? [];
  return [above ? above.offsetTop + above.offsetHeight : 0, below ? below.offsetTop : innerHeight];
}
const noGlobe = { show() {}, pin() {}, drop() {}, clearTrail() {}, run() {}, fly(at, secs) { let land; const done = new Promise((r) => { land = r; setTimeout(r, secs * 1000); }); return { done, skip: land }; } };
async function start(kept) {
  const known = recall(kept), linked = link().catch(() => {}); window.claude?.hot?.snapshot?.(() => ({ state }));
  const NEED = 854 + 690 + 412; let have = 0; // kilobytes: the map, the 3D library, the narrator's first lines
  const got = (kb) => { have += kb; $('#start').style.setProperty('--loaded', Math.min(100, (have / NEED) * 100).toFixed(1)); };
  const mapImage = surely(async () => {
    const r = await fetch('img/earth.webp'); if (!r.ok) throw new Error('map'); const parts = []; let sum = 0;
    try { for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); sum += value.length / 1024; got(value.length / 1024); } } catch (e) { got(-sum); throw e; }
    return toImage(new Blob(parts, { type: 'image/webp' }));
  });
  const library = surely(() => import('./globe.js')).then((m) => { got(690); return m; });
  const voice = Promise.all([surely(loadIndex), surely(() => fetchBank('general'))]).then(() => got(412));
  const letters = Promise.race([document.fonts.load("900 92px 'Frank Ruhl Libre'", 'אבג').catch(() => {}), nap(3000)]);
  const [img, { makeGlobe }] = await Promise.all([mapImage, library, voice, letters, known ? null : Promise.race([linked, nap(3000)])]);
  try { globe = makeGlobe($('#globe'), img, { calm, room }); } catch (e) { console.warn('No 3D here, so the globe is left out.', e); globe = noGlobe; }
  pins();
  prepare('general'); $('#start').disabled = false; home();
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
