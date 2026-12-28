// The little field-guide stickers are also replay buttons. Art is drawn at
// 100 × 100, with separate moving parts for ears, jaws, wings and tails.
import { LETTERS } from './letters.js';

const ink = '#12343b', white = '#fffbed', gold = '#ffbb35', rust = '#bd5427';
const path = (d, fill, cls = '') => `<path d="${d}" fill="${fill}" class="${cls}"/>`;
const oval = (x, y, rx, ry, color, cls = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" class="${cls}"/>`;
const dot = (x, y, r, color) => oval(x, y, r, r, color);
const group = (cls, shape) => `<g class="${cls}">${shape}</g>`;
const both = shape => `${shape}<g transform="translate(100 0) scale(-1 1)">${shape}</g>`;
const eye = (x, y, r = 3.7) => group('wild-blink', dot(x, y, r, ink) + dot(x - r * .25, y - r * .3, r * .37, 'white'));
const line = (d, color = ink, width = 2.8) => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;

function mammal(id) {
  const fur = {
    aleph: gold, veis: '#8394ac', gimmel: '#cd8945', daled: '#995231', hey: '#9087a7', vav: '#ecb86c', zayin: white,
    tes: '#ff8c27', samech: rust, fei: '#ffbe4a', reish: '#a2a8ac', shin: '#f07329', kuf: '#b77442', mems: white, feis: '#9a6b53',
  }[id];
  const lion = id === 'aleph', hippo = id === 'hey', tiger = id === 'tes', monkey = id === 'feis';
  const long = ['gimmel','vav','zayin','samech','fei','mems','kuf'].includes(id);
  const pointed = ['veis','shin','reish'].includes(id) || long;
  const high = id === 'fei' || id === 'mems';
  const hair = id === 'zayin' || id === 'samech';
  const nose = monkey ? '#ee7f6c' : hippo ? '#d099ad' : hair ? '#454453' : id === 'daled' ? '#f2bc82' : white;
  const ear = id === 'kuf' ? path('M29 35Q7 26 15 3Q29 5 37 31Z', fur) + path('M28 28Q16 20 19 10Q28 15 31 28Z','#763e40')
    : id === 'gimmel' ? oval(27,29,8,11,fur) + oval(26,28,4,6,'#914934')
    : pointed
    ? path('M21 42 Q10 26 15 10 Q30 13 40 30Z', fur) + path('M23 34 Q18 26 19 18 Q28 21 32 30Z', '#e98883')
    : dot(24, 33, 12, fur) + dot(24, 33, 7, '#863d40');
  return (lion ? path('M50 5Q65 5 71 15Q89 14 89 35Q101 48 91 61Q96 79 75 83Q66 94 50 96Q36 95 24 84Q5 81 10 62Q0 47 11 36Q9 15 29 15Q38 5 50 5','#b5471f') : '') +
    (long ? path('M34 62L24 108H76L66 62', fur) : '') +
    (high ? both(id === 'mems' ? path('M32 32L26 0Q34 4 39 29', ink) : line('M40 32L36 11','#8d4e30',6)+dot(36,11,5,'#8d4e30')) : '') +
    both(group('wild-ear', ear)) +
    (long ? path('M22 42 Q21 23 50 22 Q79 23 78 42 L69 74 H31Z', fur) : oval(50, 52, 33, 30, fur)) +
    (monkey ? both(oval(39,52,16,19,'#faab8e')) : '') +
    (tiger || id === 'zayin' ? both(path('M27 30L44 36L33 24M18 41L29 44L18 48M18 53L31 56L20 60', ink)) + path('M43 22H57L50 39Z', ink) : '') +
    (id === 'vav' ? path('M27 30Q19 17 35 18Q41 7 51 16Q59 10 64 20Q81 18 72 32Q57 21 45 30Z',white) : '') +
    (id === 'kuf' ? path('M42 68Q50 64 58 68L50 79Z',ink) : '') +
    (id === 'gimmel' ? both(line('M30 42L39 41M30 42L26 39M34 41L31 36',ink,2.5)) : '') +
    (hair ? path('M39 24Q40 12 31 10Q59 6 69 25Q56 22 48 32L49 24L38 30Z', ink) : '') +
    (id === 'fei' ? both(dot(40, 31, 5, '#b46031') + dot(29, 54, 4, '#b46031') + dot(45, 51, 3, '#b46031')) : '') +
    (id === 'reish' ? both(path('M19 41 Q34 36 48 52 L42 62 Q22 63 19 41', ink) + dot(34,49,6,'#b9d8e1')) : '') +
    (['shin','veis'].includes(id) ? both(path('M16 48 Q31 49 48 65 L50 81 Q24 79 16 48', white)) : '') +
    (id === 'mems' ? both(path('M28 31L47 49L45 66L33 54Z', ink)+dot(36,46,6,'#b9d8e1')) : '') +
    (hippo ? both(dot(32,37,11,fur) + dot(32,38,6,white)) : '') +
    (id === 'daled' ? both(dot(35,47,6,'#f2bc82')) : '') +
    both(hippo ? eye(32,38) : eye(long ? 36 : 35, long ? 46 : 48)) +
    (hippo || long ? group('wild-jaw', oval(50, hippo ? 64 : 70, hippo ? 35 : 24, hippo ? 22 : 16,nose) +
       (id === 'kuf' ? oval(50,66,10,6,ink) : '') +
       both(oval(hippo ? 31 : 39, hippo ? 57 : 67, 3.5, 4, hippo || !hair ? ink : '#1a2336')) +
       line(hippo ? 'M34 70Q50 80 66 70' : 'M43 76Q50 81 57 76', hair ? white : ink) +
       (hippo ? both(path('M35 72L36 81H42L43 75Z',white)) : ''))
    : group('wild-jaw', oval(50, 67, 13, 11, ink) + oval(50, 72, 8, 4, '#f07f79')) +
      both(oval(42,63,12,10,nose)) + path('M41 56Q50 52 59 56Q58 62 50 64Q42 62 41 56',ink) +
      (tiger || lion ? both(dot(36,62,1.3,ink)+dot(40,66,1.3,ink)) : ''));
}

function elephant() {
  return both(group('wild-ear', path('M36 29Q4 8 4 41Q4 67 29 72L39 51', '#637c99') +
    path('M29 34Q11 21 11 41Q11 59 27 61Z', '#acb0c9'))) +
    oval(50,43,28,28,'#8dabc1') + both(eye(34,46)) +
    both(path('M37 56Q36 70 26 66Q38 79 45 60Z', white)) +
    group('wild-trunk', path('M40 50 Q34 94 65 88 Q85 84 76 63 L66 66 Q70 76 60 75 Q56 74 60 50', '#7998b6') +
      line('M44 58L53 59M44 66L52 67M69 65L74 64', '#516e85', 2.7));
}

function bird(id) {
  const owl = id === 'yud', penguin = id === 'nuns', crest = id === 'chaf', pelican = id === 'sin', stork = id === 'ches';
  const body = { beis: '#4d6071', chafs:'#5d4642', tzadis:'#955235', ches: white, sin: white, yud:'#a0602d', nuns:'#64809a', chaf:'#ffb054' }[id];
  const wing = path('M41 56 Q30 28 2 25 Q5 38 17 43 L6 40 Q12 54 25 56 L15 55 Q21 68 41 68Z', stork || pelican ? '#637789' : body) +
    path('M5 27Q19 32 31 46L19 43L12 40Z',stork || penguin ? ink : '#ffffff55');
  return both(path('M40 77L31 90L49 88L47 78', gold)) +
    (penguin ? both(group('wild-wing',path('M39 49Q18 49 22 80Q38 65 39 49',ink))) : both(group('wild-wing', wing))) +
    oval(50,61,20,26,penguin ? '#48617b' : body) + oval(50,66,14,19,white) +
    (!penguin && !pelican && !stork ? both(line('M41 63L45 65M42 72L46 74', body, 2.5)) : '') +
    (owl ? both(path('M30 36L27 12L46 23Z',body)) : '') +
    (crest ? both(line('M46 29L30 8M48 24L44 5', body, 7) + dot(30,8,4,ink)+dot(44,5,4,ink)) : '') +
    oval(50,37,owl ? 26 : 21,owl ? 22 : 19,body) +
    (id === 'beis' ? both(path('M30 40L42 39L38 56L32 51Z',ink)) : '') +
    (id === 'chafs' ? path('M30 32Q31 18 50 18Q69 18 70 32L50 29Z', white) : '') +
    both(oval(owl ? 39 : 41,37,owl ? 10.7 : 7.4,owl ? 12 : 9,owl || id === 'tzadis' ? gold : white) + eye(owl ? 39 : 41,37,owl ? 5.6 : 3.8)) +
    (pelican ? group('wild-bill',path('M43 45 Q63 61 86 58 Q76 81 45 54Z',gold) + path('M43 45L87 59L42 52Z', '#f07f3e'))
      : stork ? group('wild-bill',path('M45 43H56L48 79Z','#eb482d'))
      : crest ? group('wild-bill',path('M46 43H54Q53 64 39 69Q46 58 46 43',ink))
      : group('wild-bill', path('M42 44Q50 37 58 44L50 54Z',gold)));
}

function sea(id) {
  if (id === 'mem') return both(group('wild-drift',
    line('M32 47 Q23 58 32 65 T29 82M43 48Q36 59 42 70 T40 87', '#7f66c7', 5))) +
    group('wild-pulse',path('M15 50Q15 13 50 13Q85 13 85 50Q77 62 68 54Q58 63 50 55Q42 63 32 54Q23 62 15 50', '#9e86e8') +
      line('M25 36Q28 27 38 24', '#eee3ff', 5) + both(eye(36,42)) + line('M46 47Q50 51 54 47'));
  const whale = id === 'lamed', skin = whale ? '#3477a6' : '#548495';
  return group('wild-fin', path('M67 53Q82 55 94 30Q82 30 76 40Q73 31 61 33L72 46Q69 47 65 46',skin)) +
    (whale ? group('wild-spray', line('M34 40Q31 19 17 24M34 38Q37 18 52 17M35 35V13', '#26adc3', 5) + dot(25,12,3,'#26adc3') + dot(44,8,2.5,'#26adc3'))
      : path('M32 39L52 16L55 42Z',skin)) +
    path('M12 60Q10 20 54 37Q72 52 77 42Q72 77 35 76Q12 75 12 60',skin) +
    path('M13 60Q43 70 65 61Q45 82 22 73Q14 70 13 60',white) +
    eye(25,50) + line('M13 59 Q25 64 34 58') +
    group('wild-fin',path('M42 56Q40 74 61 76L53 56', '#285d7a'));
}

function ground(id) {
  if (id === 'tzadi') return group('wild-ear',path('M23 59L11 59Q11 75 21 75L27 65 M55 59L45 59Q43 77 55 77L63 67','#456f49')) +
    group('wild-jaw',path('M47 50L61 46Q64 25 79 29Q95 32 94 49Q92 68 52 64', '#6cab57') + eye(78,43)+line('M82 53Q89 56 93 50')) +
    path('M7 61Q12 26 34 26Q58 26 66 61Z','#6f793a') + path('M23 44L32 33L45 38L47 51L31 54Z','#c0b954') +
    line('M9 62H64','#e1bc54',6);
  if (id === 'nun') return oval(44,76,34,11,'#509755') +
    group('wild-sway', path('M19 78Q21 58 43 55Q56 53 45 39L66 37Q81 62 55 69Q41 73 40 80', '#6ba941') +
      path('M41 43Q36 14 64 17Q92 21 83 43Q79 53 60 50Z','#80bf4b') +
      path('M47 44Q71 48 83 40Q80 56 55 51Z', '#f8da62') +
      eye(58,32,6) + dot(79,34,2,ink) + group('wild-tongue', line('M80 46L88 51L94 50M88 51L91 57', '#e73939',2)));
  if (id === 'taf') return group('wild-jaw',path('M12 52Q16 83 74 75Q94 73 93 58Z','#69a750') +
    path('M30 57L36 50L43 58L51 51L58 58L66 51L72 57L78 53L89 60L62 66Z',white)) +
    path('M10 60Q15 19 33 31Q50 9 57 37L80 44Q96 33 95 52Q96 64 47 58L28 54Q25 65 10 60', '#45975b') +
    dot(44,33,8,gold) + eye(44,33) + dot(86,48,2.8,ink) + line('M16 44L19 47M23 41L28 42','#196051');
  if (id === 'saf') return group('wild-glow', dot(50,68,27,'#e5ff6c99') + dot(50,68,20,'#ebff73')) +
    both(group('wild-wing',path('M50 41Q9 27 10 69Q36 75 50 41','#ecfffc'))) +
    oval(50,55,12,25,'#185965') + oval(50,74,10,9,'#dcff4b') +
    both(line('M49 30Q47 15 33 11', white, 2.5) + dot(33,11,3,white)) +
    dot(50,33,16,ink) + both(dot(43,33,4,white)+dot(44,34,2,ink));
  // A scorpion's segmented tail curls above its pincers.
  return group('wild-sway', line('M50 57Q29 40 47 22Q58 10 71 20','#25465c',9) +
    path('M65 16Q87 12 78 35L68 25Z', ink)) +
    both(line('M45 53L27 43L23 28M46 58L24 56L13 51M46 62L26 63L15 68M46 66L31 72L27 80M46 71L39 78L40 88','#367387',4) +
      group('wild-bill', path('M29 43Q5 42 14 20L22 33L28 23Q39 30 29 43',ink))) +
    oval(50,63,14,19,'#235368') + both(dot(44,55,3,white)) + line('M40 65H60M42 72H58','#69b1c5',3);
}

export function sticker(id) {
  const animal = id === 'pei' ? elephant() :
    ['beis','chafs','tzadis','ches','sin','yud','nuns','chaf'].includes(id) ? bird(id) :
    ['kaf','mem','lamed'].includes(id) ? sea(id) :
    ['tzadi','nun','taf','saf','ayin'].includes(id) ? ground(id) : mammal(id);
  const sky = id === 'saf' ? '#266061' : ['kaf','mem','lamed','nuns','sin','hey'].includes(id) ? '#b4ebf1' : '#ffdc79';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${sky}"/>${group('wild-hop',animal)}</svg>`;
}

// Stylized effects and habitat sounds. Recordings are intentionally short
// enough to fit in the quiet beat before the narrator starts.
const effects = {
  zayin: 'canter', ches: 'clatter', tes: 'splash', yud: 'owl', kaf: 'bubbles', chaf: 'whoop',
  lamed: 'splash', mem: 'bubbles', nun: 'hiss', samech: 'hooves', ayin: 'scuttle', fei: 'crunch',
  tzadi: 'leaves', kuf: 'thump', reish: 'creek', shin: 'snow', sin: 'pelican', taf: 'snap',
  saf: 'rustle', chafs: 'splash', mems: 'canter', nuns: 'peep', feis: 'monkey', tzadis: 'hawk',
};

export function encounter(id, { host, signal, play, sayName }) {
  if (signal.aborted) return false;
  const button = document.createElement('button'), effect = effects[id];
  button.className = 'wild-sticker';
  button.type = 'button';
  button.setAttribute('aria-label', effect ? `Replay ${LETTERS[id].en.toLowerCase()} scene sound` : `Hear the Hebrew name for ${LETTERS[id].en.toLowerCase()}`);
  button.innerHTML = sticker(id) + '<i aria-hidden="true"><svg><use href="#i-again"/></svg></i>';
  host.append(button);

  let until = 0, timer;
  const animate = () => {
    clearTimeout(timer);
    button.classList.remove('is-playing');
    void button.offsetWidth;
    button.classList.add('is-playing');
    timer = setTimeout(() => button.classList.remove('is-playing'), 1650);
  };
  const sound = () => {
    until = performance.now() + 1650;
    // A failed or slow connection must never block the next move.
    Promise.resolve(play(`wildlife/${effect}.mp3`)).catch(() => {});
  };

  for (const event of ['pointerdown', 'pointerup', 'pointercancel']) {
    button.addEventListener(event, e => e.stopPropagation(), { signal });
  }
  button.addEventListener('click', e => {
    e.stopPropagation();
    if (performance.now() < until) return;
    animate();
    if (effect) sound();
    else { until = performance.now() + 700; sayName?.(); }
  }, { signal });
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    button.remove();
  }, { once: true });
  animate();
  if (effect) sound();
  return Boolean(effect);
}
