// The four pages keep every lesson reachable with one tap. The numbered
// tabs and arrows are redundant on purpose so prereaders can use either.
const titles = ['First', 'More', 'Shva+', 'Chataf'];
const arrow = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 6l10 10-10 10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const text = str => String(str ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function routeMenu({ vowels, words, p, art, he, icon, group = 0 }) {
  const pages = [...new Set(vowels.map(v => v.group))].sort((a,b) => a-b);
  const current = pages.includes(group) ? group : pages[0];
  const lessons = vowels.filter(v => v.group === current);
  const page = pages.indexOf(current);
  const earned = word => Boolean(p.words[word.id]?.tries);
  const tabs = pages.map((number, i) => {
    const label = titles[number] || 'More';
    const contents = vowels.filter(v => v.group === number).map(v => v.label).join(', ');
    return '<button data-do="group-' + number + '" aria-pressed="' + (current === number) +
      '" aria-label="' + text(label + '. ' + contents) + '"><span>' + (i+1) + '</span>' + label + '</button>';
  }).join('');
  const cards = lessons.map(v => {
    const set = words.filter(w => w.vowel === v.id);
    const collected = set.filter(earned).length;
    const stickers = set.slice(0,2).map(w => '<span class="rd-sticker">' + art(w) +
      (earned(w) ? icon('star') : '') + '</span>').join('');
    const title = text(v.label), sound = text(v.sound);
    const letters = String(v.example).replace(/[\u0591-\u05c7]/g,'').length;
    const label = title + ', ' + sound + '. ' + collected + ' of ' + set.length + ' words found.';
    return '<button class="rd-path" data-letters="' + letters + '" data-do="' + text(v.id) + '" aria-label="' + label + '">' +
      he(text(v.example)) + '<span class="rd-vowel">' + title + '<small>' + sound + '<span class="rd-found">' + collected + '/' + set.length + '</span></small></span>' +
      '<span class="rd-stickers">' + stickers + '</span>' + icon('play') + '</button>';
  }).join('');
  const change = (step, label) => '<button class="rd-arrow" aria-label="' + label + ' group" data-do="group-' +
    pages[(page + step + pages.length) % pages.length] + '">' + arrow + '</button>';

  return '<div class="rd-heading"><p class="rd-kicker">Level 2</p><h2>Nekudos</h2></div>' +
    '<div class="rd-tabs" role="group" aria-label="Nekudos">' + tabs + '</div>' +
    '<div class="rd-routes" data-count="' + lessons.length + '">' + cards + '</div>' +
    '<div class="rd-browse">' + change(-1, 'Previous') +
    '<button class="rd-hunt" data-do="hunt">' + icon('camera') + 'Picture hunt<span>' +
    words.filter(earned).length + '/' + words.length + '</span></button>' + change(1, 'Next') + '</div>';
}
