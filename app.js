// Runs the game: which screen is showing, what the narrator says, and what each tap does.
//   home -> trip (find the letter, fly there) -> shoot (blurry hint, take the picture) -> reveal (the word and one true thing)
//        -> check, once or twice (which letter was that?) -> the next trip
import { LETTERS } from './letters.js';
import { ENDINGS, ORDER, bringBack, cheer, found, fresh, isSolid, merge, record, revive, startOver } from './brain.js?v=2';
import { parts } from './lines.js';
import { safariStep, albumKey, missionStep, difference, tip } from './safari.js?v=2';
import { active, profile, extras, update, logAnswer, showFamily } from './family.js?v=3';
import { startReading, readingSummary, readingGuide } from './reading.js?v=3';
import { encounter } from './wildlife.js?v=2';
import { wildlifePlayer, loadIndex, fetchBank, prepare, unlock, pause, wake, say, hush, seconds, takes, label, fx, engine } from './sound.js?v=3';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const never = new Promise(() => {});
const nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
const any = (list) => list[Math.floor(Math.random() * list.length)];
/** Something to wait for, that happens when `open()` is called. Buttons wait on these until the words that matter have been said. */
const gate = () => { let open; const g = new Promise((r) => { open = r; }); g.open = open; return g; };

// The original save stays in place for the lion. Siblings use independent
// keys and a per-tab fallback keeps profile switching safe in private windows.
let KEY = albumKey(active()), OLD = KEY+'-old', state = fresh(), old = null;
const memory = new Map();
function stored(key) {
  try { return JSON.parse(memory.get(key) ?? localStorage.getItem(key)); } catch { return null; }
}
function store(key,what) {
  const json = JSON.stringify(what);
  try { localStorage.setItem(key,json); memory.delete(key); }
  catch { memory.set(key,json); }
}
function save() {
  const mine = state;
  state = merge(mine,revive(stored(KEY)));
  store(KEY,state);
  if (state !== mine && globe) pins();
}
function recall() {
  state = revive(stored(KEY));
  const before = stored(OLD);
  old = before && revive(before);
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

// ---------- touch: a small child presses slowly and slides, so a press counts if the finger lifts anywhere near, and also taps again and again,
// so a press that begins before `ready` does nothing: it was meant for the last screen, or for a question not heard yet ----------
function press(el, fn, { signal, ready } = {}) {
  let id = null, open = !ready; const opt = { signal }; ready?.then(() => { open = true; });
  const up = () => { id = null; el.classList.remove('down'); };
  el.addEventListener('pointerdown', (e) => { if (e.button || !open) return; id = e.pointerId; el.classList.add('down'); }, opt); // the newest finger counts, in case the phone lost track of the last one
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return; up();
    const r = el.getBoundingClientRect(), slop = 26;
    if (e.clientX > r.left - slop && e.clientX < r.right + slop && e.clientY > r.top - slop && e.clientY < r.bottom + slop) fn(e);
  }, opt);
  el.addEventListener('pointercancel', up, opt);
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') up(); }, opt);
  el.addEventListener('click', (e) => { if (e.detail === 0 && open) fn(e); }, opt); // keyboard and screen readers
  signal?.addEventListener('abort', up);
}
let away = false; // another app is in front, or the phone is locked
for (const kind of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(kind, () => { if (away) returned(); unlock(); }, true); // a touch means somebody is back, even if the phone forgot to say so
addEventListener('contextmenu', (e) => { if (!e.target.closest('#about')) e.preventDefault(); });

// ---------- scenes: leaving one stops everything it was waiting for ----------
let scene = null, replay = null, globe = null;
let since = 0; // when this screen came up
addEventListener('click', (e) => { if (performance.now() - since < 450 && e.target.closest?.('a')) e.preventDefault(); }, true); // the tap that opens a page can land on a link in it as well
function enter(name) {
  scene?.end(); hush(); since = performance.now();
  const off = new AbortController(), timers = new Set(), settled = nap(450); let nag = 0;
  const gone = () => off.signal.aborted;
  const me = scene = {
    signal: off.signal,
    end() { off.abort(); timers.forEach(clearTimeout); nag++; me.close?.(); },
    tap: (el, fn, ready = settled) => press(el, fn, { signal: off.signal, ready }),
    say: (key, after, heard) => (gone() ? never : say(line(key), after, heard)),
    wait: (ms) => (gone() ? never : new Promise((r) => { timers.add(setTimeout(r, ms)); })),
    live: (p) => new Promise((r) => { p.then((v) => { if (!gone()) r(v); }); }),
    /** If nobody does anything, repeats itself after 7, 11 and 18 seconds, then stops. */
    async remind(fn) { const mine = ++nag; for (const [i, s] of [7, 11, 18].entries()) { await me.wait(s * 1000); if (mine !== nag) return; await fn(i); if (mine !== nag) return; } },
    /** Stops the reminders. What it returns tells `moved` whether anything has happened since. */
    still: () => ++nag,
    moved: (then) => nag !== then,
  };
  replay = null; document.body.dataset.scene = name; globe.run(['home', 'trip', 'party'].includes(name));
  document.body.classList.toggle('practice',focus.length > 0);
  badge(); trail();
  if (['teach','trip','check','shoot','reveal','compare','party'].includes(name)) me.tap($('#takeoff'),home);
  return me;
}
function badge() { const n = found(state).length; $('#album-open b').textContent = n || ''; $('#album-open').classList.toggle('none', !n && !old); }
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
// A child can use both levels. Practice picks only apply on the grown-up launch.
let now = null, focus = [], focusTurn = 0, practiceTrail = [], quick = false;
const play = step => step.teach ? teach(step) : step.kind === 'trip' ? trip(step) : check(step);
function go(wish = null) {
  if (!wish && !focus.length) {
    const prize = extras().prize;
    if (prize && Array.isArray(prize.ids) && prize.ids.length === 3 && prize.ids.every(id => ORDER.includes(id))) {
      celebration(prize); return;
    }
    const [kind, after] = cheer(state);
    if (kind) { state = after; save(); party(kind); return; }
  }
  now = safariStep(state, {wish, focus: wish ? [] : focus, index:focusTurn, guided:extras().guided});
  prepare('guide', 'general', ...now.options);
  if (now.kind === 'trip') { big(now.id).catch(() => {}); small(now.id).catch(() => {}); }
  else now.options.filter(o => state.got[o]).forEach(o => small(o).catch(() => {}));
  play(now);
}
const resume = () => now ? play(now) : go();

function trail() {
  const saved = extras();
  const ids = focus.length ? practiceTrail : saved.prize?.ids ?? saved.trail;
  const good = Array.isArray(ids) ? ids.filter(x => ORDER.includes(x)) : [];
  $('#trail').innerHTML = [0,1,2].map(i => good[i]
    ? '<img src="img/'+good[i]+'-s.webp" alt="'+LETTERS[good[i]].en+'">'
    : '<span><svg><use href="#i-camera"/></svg></span>').join('');
  $('#trail').setAttribute('aria-label',good.length+' of 3 photos');
}
function landedPhoto(id) {
  const saved = extras();
  const progress = missionStep(focus.length ? {...saved,trail:practiceTrail} : saved,id,Date.now());
  if (focus.length) {
    focusTurn++;
    practiceTrail = progress.prize?.ids ?? progress.trail;
    if (progress.prize) {
      update({missions:progress.missions});
      const earned = progress.prize;
      // Keep the full safari's partial badge separate from the practice flight.
      return () => celebration(earned, true);
    }
    if (focus.length === ORDER.length && focusTurn === ORDER.length) return () => slideshow(home, ORDER);
  } else update(progress);
  return () => go();
}
function celebration(prize, practice = false) {
  const me = enter('prize'), {avatar,label} = profile(), ids = prize.ids;
  if (!practice) update({prize:null});
  const done = () => {
    if (practice && (quick || focusTurn >= focus.length)) { home(); return; }
    if (practice) practiceTrail = [];
    go();
  };
  $('#prize h2').textContent = avatar + ' ' + label + '’s badge!';
  $('#prize p').textContent = 'Three photos • ' + extras().missions.length + (extras().missions.length === 1 ? ' badge' : ' badges');
  const cards = ids.map(id => {
    const card = mount(id);
    develop(card,id,{src:'img/'+id+'-s.webp'});
    me.tap(card,() => me.say('pair-'+id));
    return card;
  });
  $('#prize-photos').replaceChildren(...cards);
  const watch = () => slideshow(() => celebration(prize,practice),ids);
  me.tap($('#watch'),watch);
  me.tap($('#more'),done);
  me.tap($('#takeoff'),home);
  open(); fx('star'); me.say('win',.5);
}
function practice(ids, oneRound = false) {
  focus = ids; focusTurn = 0; practiceTrail = []; quick = oneRound;
  const me = enter('launch');
  $('#launch h2').textContent = focus.length > 5 ? 'All 32 letters' : 'Photo mission';
  $('#launch p').textContent = focus.length > 5 ? 'Start with Aleph' : '📷 📷 📷';
  $('#launch .flight-list').replaceChildren(...focus.slice(0,5).map(id => {
    const tile = mount(id); tile.disabled = true; return tile;
  }));
  me.tap($('#takeoff'),home); me.tap($('#launch-go'),() => go());
  me.say(focus.length > 5 ? 'g-back' : 'mission',.05).then(() => go());
}
function family(mode = 'dashboard', back = home) {
  const me = enter('family'), root = $('#family');
  me.tap($('#close'),back);
  showFamily({root,signal:me.signal,state,mode,readingSummary:readingSummary(extras().reading),
    onReadingGuide: anchor => readingGuide(anchor, keys => say(keys.flatMap((k,i) => i ? [.26,k] : [k]))),
    onSettings: () => about(() => family('dashboard',back)),
    onStart: () => practice(extras().focus),
    onSwitch: () => {
      KEY = albumKey(active()); OLD = KEY+'-old';
      recall(); pins(); album.scroll = 0; home();
    }});
}
function reading() {
  const me = enter('reading');
  me.tap($('#close'),home);
  prepare('reading','nekudos','mem','daled');
  startReading({root:$('#reading'),signal:me.signal,progress:extras().reading,fx,exit:home,
    save: reading => { if (!me.signal.aborted) update({reading}); },
    say: keys => {
      if (me.signal.aborted) return never;
      const parts = (Array.isArray(keys) ? keys : [keys]).map(k => k.startsWith('name-') ? k+'-'+take(k) : k);
      return say(parts.flatMap((p,i) => i ? [.22,p] : [p]));
    }});
}

function home() {
  now = null; focus = []; focusTurn = 0; quick = false; practiceTrail = [];
  const me = enter('home'), start = $('#start'); let begun = 0;
  open(); globe.clearTrail(); globe.drop(null);
  globe.show('home', { spin:true,pins:'all' });
  start.classList.add('ready');
  $('#player').textContent = profile().avatar;
  $('#player').setAttribute('aria-label',profile().label+' • Switch player');
  $('#tagline').textContent = 'Where shall we fly?';
  me.tap($('#grown'), () => { fx('tap'); family(); });
  me.tap($('#player'), () => { fx('tap'); family('profiles'); });
  me.tap($('#reader'), () => { fx('tap'); reading(); });
  me.tap(start, async () => {
    if (begun) { if (performance.now() - begun > 2000) { fx('tap'); go(); } return; }
    begun = performance.now(); fx('tap'); start.classList.remove('ready');
    prepare('guide');
    await me.say(found(state).length ? 'g-back' : 'g-hello',0.1); go();
  },null);
}

function teach(step) {
  const me = enter('teach'), tile = mount(step.id), id = step.id;
  $('#new-letter').replaceChildren(tile); $('#teach h2').textContent = called(id);
  open(); let tapped = false;
  const name = 'name-'+id+'-'+take('name-'+id);
  const announce = () => say([name,.22,'intro'],.15);
  replay = () => { if (!tapped) announce(); };
  announce().then(() => me.remind(() => { nudge(tile); return say([name]); }));
  me.tap(tile, async () => {
    if (tapped) return;
    tapped = true; me.still(); tile.classList.add('yes'); fx('tap');
    step.teach = false;
    await say([name],.1); await me.wait(180); trip(step);
  },nap(700));
}

// After a mix-up, teach the feature before a fresh attempt. Carry the mistake
// through the retry so a correct second tap never counts as an unaided answer.
function contrast(step,other,wrong,hinted) {
  const id = step.id, cue = difference(id,other);
  const me = enter('compare'), cards = [id,other].map(mount);
  $('#compare h2').textContent = called(id);
  $('#compare p').textContent = tip[cue];
  if (['beis','veis'].includes(id) && ['kaf','chaf'].includes(other)) $('#compare p').textContent = 'The bottom sticks out';
  if (['kaf','chaf'].includes(id) && ['beis','veis'].includes(other)) $('#compare p').textContent = 'A smooth bend at the bottom';
  $('#pair').replaceChildren(...cards);
  for (const card of cards) {
    const who = card.dataset.id, mark = card.querySelector('.ch');
    const base = LETTERS[who].ch.replace(/[\u05bc\u05c1\u05c2]/gu,'');
    if (base !== LETTERS[who].ch) { mark.dataset.base = base; mark.classList.add('contrast-dot'); }
    card.classList.toggle('target',who === id);
    me.tap(card,() => explain(who));
  }
  let ready = false;
  const next = $('#retry');
  next.classList.remove('ready');
  function explain(who) {
    const key = 'name-'+who;
    const line = [key+'-'+take(key)];
    if (who === id) line.push(.15,cue);
    return say(line).then(() => { ready = true; next.classList.add('ready'); });
  }
  replay = () => explain(id);
  explain(id);
  me.tap(next,() => {
    if (!ready) return;
    const options = [...step.options];
    options.push(options.shift());
    now = {...step,options,prior:[...wrong],hinted};
    play(now);
  });
}
// ---------- trip: find the letter, then fly ----------
function trip(step) {
  const { id, options } = step, L = LETTERS[id], me = enter('trip'), wrong = [...(step.prior ?? [])], asked = gate(); let over = false, hinted = !!step.hinted;
  globe.show('ask'); globe.clearTrail(); globe.drop(null); open();
  $('#ask').textContent = `Find ${called(id)}`; $('#ask').style.opacity = 1; $('#where').textContent = L.place; $('#where').classList.remove('on');
  const cards = $('#cards'); cards.className = ''; cards.replaceChildren(...options.map(mount));
  const ask = (after) => me.say(`ask-${id}`, after, asked.open), right = cards.querySelector(`[data-id=${id}]`);
  const nag = (times) => { if (times) { hinted = step.hinted = true; nudge(right); } return ask(); };
  replay = () => { if (over) return; me.still(); ask().then(() => me.remind(nag)); };
  for (const card of cards.children) me.tap(card, () => pick(card.dataset.id, card), asked);
  const news = !step.prior && ENDINGS.includes(id) && !ENDINGS.some((e) => state.got[e]); // the first of the five: say why there is another Chaf
  (news ? me.say('g-ends', 0.55).then(() => ask(0.25)) : ask(0.55)).then(() => me.remind(nag));

  async function pick(o, card) {
    if (over) return; const mine = me.still();
    if (o !== id) {
      if (!wrong.includes(o)) wrong.push(o);
      step.prior = [...wrong];
      if (difference(id,o)) { fx('tap'); contrast(step,o,wrong,hinted); return; }
      fx('wrong'); card.classList.add('out'); await me.say(`thats-${o}`, 0.12); if (me.moved(mine)) return; await ask(0.12); if (!me.moved(mine)) me.remind(nag); return;
    }
    over = true; fx('right'); card.classList.add('yes'); cards.classList.add('fly'); $('#ask').style.opacity = 0;
    const secs = Math.max(3.4, seconds(line(`go-${id}`)) + 0.5);
    const said = me.say(`go-${id}`, 0.4); await me.wait(calm ? 0 : 450);
    const land = me.close = engine(), landed = globe.fly(L.at, secs);
    me.wait(secs * 520).then(() => $('#where').classList.add('on')); await me.live(landed);
    land(); fx('pin'); $('#where').classList.add('on'); if (!state.got[id]) globe.pin(id, L.at, L.ch); globe.drop(id);
    await me.live(Promise.all([surely(() => big(id)), me.wait(900), said])); // a phone set to reduce motion lands long before the words are over
    await shut(me); shoot(step, { wrong, hinted });
  }
}
function nudge(card) { card.classList.remove('nudge'); void card.offsetWidth; card.classList.add('nudge'); }

// ---------- shoot: a blurry close-up and a hint, then the picture ----------
async function shoot(step, how) {
  const { id } = step, L = LETTERS[id], me = enter('shoot'), shutter = $('#shutter'); let taken = false;
  $('#shot').classList.remove('sharp'); $('#clue').textContent = L.clue; shutter.classList.remove('ready');
  load(await me.live(surely(() => big(id)))); const [x, y, z] = L.look; aim([x, y, z * 1.15]); open();
  const clue = async (after) => { await me.say(`clue-${id}`, after); shutter.classList.add('ready'); };
  const nag = () => me.say('g-shoot');
  replay = () => { if (taken) return; me.still(); clue().then(() => me.remind(nag)); };
  const ready = nap(700); me.tap(shutter, take, ready); me.tap(film.pane, take, ready);
  await clue(0.35); if (found(state).length < 2) await me.say('g-shoot', 0.25); me.remind(nag);

  async function take() {
    if (taken) return; taken = true; me.still(); hush(); shutter.classList.remove('ready');
    logAnswer({id,...how});
    state = record(state, { kind: 'trip', id, ...how }); now = null; save();
    const after = landedPhoto(id); trail(); // at the press, so nothing that happens in the next two seconds can lose it
    fx('focus'); $('#shot').classList.add('sharp'); aim([x, y, z], 500); await me.wait(1050);
    aim(whole(id), 900); await me.wait(980);
    fx('shutter'); reveal(id,null,after);
  }
}

// ---------- reveal: the word, the animal, one true thing ----------
function write(id) {
  const L = LETTERS[id], [before, letter, after] = L.word, b = document.createElement('b'); b.textContent = letter;
  $('#tile .ch').textContent = L.ch; $('#word').replaceChildren(before, b, after); $('#en').textContent = L.en; $('#spot').textContent = L.place; $('#photo').alt = L.en;
  for (const el of [$('#tile'), $('#word')]) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  film.showing = id;
}
function reveal(id, back = null, after = () => go()) {
  const L = LETTERS[id], me = enter('reveal'), onward = $('#onward'), begun = gate(), told = gate(); // the one true thing: under way, and told to the end
  write(id); drift(id); open(); onward.classList.remove('ready'); onward.querySelector('use').setAttribute('href', back ? '#i-album' : '#i-plane');
  $('#flash').animate([{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: back ? 1 : 560, easing: 'ease-out' });
  small(id).then((img) => { if (state.got[id]) globe.pin(id, L.at, L.ch, img); }, () => {});
  const ready = () => { onward.classList.add('ready'); me.remind(() => (back ? undefined : me.say('g-plane'))); };
  const tell = (after) => { me.still(); return me.say(`fact-${id}`, after, begun.open).then(() => { told.open(); ready(); }); }, name = () => { me.still(); return me.say(`pair-${id}`).then(ready); };
  replay = () => tell(); for (const el of [$('#tile'), $('#word'), film.pane]) me.tap(el, name, told);
  me.tap(onward, () => { fx('tap'); if (back) back(); else after(); }, back ? undefined : begun);
  const effect = encounter(id,{host:film.pane,signal:me.signal,play:wildlifePlayer(me.signal),
    sayName:() => told.then(() => { if (!me.signal.aborted) name(); })});
  if (back) { me.say(`pair-${id}`, effect ? 1.8 : 0.1).then(() => tell(0.35)); return; }
  const n = found(state).length;
  me.say(`fact-${id}`, effect ? 1.8 : 0.5, begun.open).then(async () => { told.open(); onward.classList.add('ready'); if (n < 3) await me.say('g-plane', 0.3); else if (n % 3 === 0) await me.say(any(['g-good4', 'g-good5']), 0.2); ready(); });
}

// ---------- check: which one was it? ----------
function check(step) {
  const { id, options } = step, me = enter('check'), slides = $('#slides'), wrong = [...(step.prior ?? [])], asked = gate(); let over = false, hinted = !!step.hinted;
  open(); $('#which').textContent = `Where’s ${called(id)}?`; slides.replaceChildren(...options.map(mount)); slides.dataset.n = options.length;
  for (const card of slides.children) me.tap(card, () => pick(card.dataset.id, card), asked);
  const ask = (after) => me.say(`where-${id}`, after, asked.open), right = slides.querySelector(`[data-id=${id}]`);
  const nag = (times) => { if (times) { hinted = step.hinted = true; nudge(right); } return ask(); };
  replay = () => { if (over) return; me.still(); ask().then(() => me.remind(nag)); };
  (state.sinceTrip === 0 ? me.say('g-check', 0.3).then(() => ask(0.1)) : ask(0.4)).then(() => me.remind(nag));

  async function pick(o, card) {
    if (over) return; const mine = me.still();
    if (o !== id) {
      if (!wrong.includes(o)) wrong.push(o);
      step.prior = [...wrong];
      if (difference(id,o)) { fx('tap'); contrast(step,o,wrong,hinted); return; }
      fx('wrong'); const said = me.say(`thats-${o}`, 0.2);
      if (!card.classList.contains('out')) { // its picture shows which letter that one is, then it turns back over
        card.classList.add('out', 'shown'); const back = state.got[o] ? await me.live(flip(card, o, me)) : null;
        await Promise.race([said, me.wait(2500)]); if (back) await me.live(back()); card.classList.remove('shown');
      } else await said;
      if (me.moved(mine)) return; await ask(0.15); if (!me.moved(mine)) me.remind(nag); return;
    }
    over = true; fx('right'); card.classList.add('yes'); for (const c of slides.children) if (c !== card) c.classList.add('fade');
    logAnswer({id,wrong,hinted});
    const had = isSolid(state, id); state = record(state, { kind: 'check', id, wrong, hinted }); now = null; save(); const has = isSolid(state, id);
    if (had && has) card.insertAdjacentHTML('beforeend', STAR); // not while the question is open: it would give away which letters are known best
    flip(card, id, me); await me.say(`pair-${id}`, 0.3); me.tap($('#check'), () => go());
    if (!had && has) { card.insertAdjacentHTML('beforeend', STAR); card.lastElementChild.classList.add('new'); fx('star'); await me.wait(1100); }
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
const CHEER = { five: '5 pictures!', ten: '10 pictures!', twenty: '20 pictures!', all: 'Every single letter!' };
async function party(kind) {
  const me = enter('party'), on = $('#cheered'), said = gate(), leave = () => (kind === 'all' ? slideshow(() => go()) : go());
  globe.clearTrail(); globe.drop(null); globe.show('party', { spin: true }); open(); on.classList.remove('ready'); $('#cheer').textContent = CHEER[kind];
  me.tap(on, () => { fx('tap'); leave(); }, said);
  fx('big'); await me.say(`g-${kind}`, 0.9); said.open(); if (kind === 'all') { leave(); return; } on.classList.add('ready');
}
async function slideshow(back, list = found(state)) {
  const me = enter('reveal'); let jump = null;
  $('#shot').classList.add('sharp'); document.body.classList.add('showing'); me.close = () => document.body.classList.remove('showing');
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
  me.tap($('#close'), () => { fx('tap'); from(); }); me.tap($('#show'), () => slideshow(here)); me.tap($('#about-open'), () => family('dashboard',here));
  me.tap($('#landing'), home);
  me.tap($('#revisit'), () => practice(ORDER));
  me.tap($('#review'), () => {
    const leastRecent = [...ORDER].sort((a,b) => (state.got[a]?.at ?? 0) - (state.got[b]?.at ?? 0));
    practice(leastRecent.slice(0,3),true);
  });
}
async function look(id, back) { prepare(id); const me = scene, img = await me.live(surely(() => big(id))); $('#shot').classList.add('sharp'); document.body.dataset.scene = 'reveal'; load(img); reveal(id, back); }
function about(back) {
  const me = enter('about'), reset = $('#reset'), undo = $('#undo'); let sure = false, last = 0, leave = back;
  const tools = () => { sure = false; reset.textContent = 'Reset letter album'; reset.disabled = !found(state).length; undo.hidden = !old; };
  $('#about').scrollTop = 0; tools(); me.tap($('#close'), () => leave()); me.tap($('#names-open'), () => { fx('tap'); names(() => about(back)); });
  $('#kept').textContent = 'The album stays in this browser on this device. Each player has a separate album. Clearing site data removes the albums.';
  me.tap(reset, () => {
    const hasty = performance.now() - last < 1200; last = performance.now(); if (reset.disabled) return;
    if (!sure) { sure = true; reset.textContent = 'Tap again to reset this album'; return; }
    if (hasty) return; // that was a child drumming on the button, not a grown-up who is sure
    [state, old] = startOver(state, old, Date.now()); store(OLD, old); update({trail:[],prize:null}); save(); now = null; pins(); leave = home; tools();
  });
  me.tap(undo, () => { fx('tap'); state = bringBack(state, old, Date.now()); save(); old = null; store(OLD, old); now = null; pins(); leave = back; tools(); });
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
function returned() { away = false; wake(); if (scene) unlock(); globe?.run(['home', 'trip', 'party'].includes(document.body.dataset.scene)); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { away = true; pause(); globe?.run(false); } else returned(); });

// ---------- opening: fetch what the first minute needs, with the red button filling up as it comes ----------
/** Where the words above the globe end and the buttons below it begin, in pixels, for the scenes that have both. */
function room(frame) {
  const [above, below] = { home: [$('#tagline')], ask: [$('#ask'), $('#cards')], party: [$('#cheer'), $('#cheered')] }[frame] ?? [];
  return [above ? above.offsetTop + above.offsetHeight : 0, below ? below.offsetTop : innerHeight];
}
const noGlobe = { show() {}, pin() {}, drop() {}, clearTrail() {}, run() {}, fly: (at, secs) => nap(secs * 1000) };
async function start() {
  recall();
  const NEED = 854 + 690 + 388; let have = 0; // kilobytes: the map, the 3D library, the narrator's first lines
  const got = (kb) => { have += kb; $('#start').style.setProperty('--loaded', Math.min(100, (have / NEED) * 100).toFixed(1)); };
  const mapImage = surely(async () => {
    const r = await fetch('img/earth.webp'); if (!r.ok) throw new Error('map'); const parts = []; let sum = 0;
    try { for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); sum += value.length / 1024; got(value.length / 1024); } } catch (e) { got(-sum); throw e; }
    return toImage(new Blob(parts, { type: 'image/webp' }));
  });
  const library = surely(() => import('./globe.js')).then((m) => { got(690); return m; });
  const voice = Promise.all([surely(loadIndex), surely(() => fetchBank('general'))]).then(() => got(388));
  const letters = Promise.race([document.fonts.load("900 92px 'Frank Ruhl Libre'", 'אבג').catch(() => {}), nap(3000)]);
  const [img, { makeGlobe }] = await Promise.all([mapImage, library, voice, letters]);
  try { globe = makeGlobe($('#globe'), img, { calm, room }); pins(); } catch (e) { console.warn('No 3D here, so the globe is left out.', e); globe = noGlobe; }
  prepare('general','guide'); $('#start').disabled = $('#reader').disabled = false; home();
}
start();
