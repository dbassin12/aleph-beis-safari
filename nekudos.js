// A lesson names a printed sign, then models it twice in a readable context.
// A dot over a vav and a dot directly on a letter both belong to Cholam.
// Both Shvas print the same way. A quiet Shva needs a preceding vowel.
const clip = token => 'rd-' + token;
const sample = (text, token, label, letter) =>
  ({text:text.normalize('NFC'), key:clip(token), label, letter});
const pair = (base, target, alt) => [
  sample(target[0],target[1],target[2],base),
  sample(alt[0],alt[1],alt[2],base)
];
function lesson(group,id,label,mark,sound,example,voice,models) {
  return {group,id,label,mark,sound,example,voice:voice.map(clip),models};
}
const memAh = ['מַ','ma','mah'], memEh = ['מֶ','me','meh'], memEe = ['מִ','mi','mee'];
const dalAh = ['דַּ','da','dah'], dalEh = ['דֶּ','de','deh'], dalEe = ['דִּ','di','dee'];
const memAw = ['מָ','maw','maw'], dalAw = ['דָּ','daw','daw'];
const ah = ['אֲ','shorta','ah'], eh = ['אֱ','shorte','eh'], aw = ['אֳ','shorto','aw'];
export const VOWELS = [
  lesson(0,'patach','Patach','ַ','ah','אַ',['patach'],[
    pair('mem',memAh,memEe), pair('daled',dalAh,dalEh)]),
  lesson(0,'chirik','Chirik','ִ','ee','אִ',['chirik'],[
    pair('mem',memEe,memEh), pair('daled',['דִּי','di','dee'],['דַּ','da','dah'])]),
  lesson(0,'segol','Segol','ֶ','eh','אֶ',['segol'],[
    pair('mem',memEh,memAh), pair('daled',dalEh,dalEe)]),
  lesson(0,'kamatz','Kamatz','ָ','aw','אָ',['kamatz','aw'],[
    pair('mem',memAw,memAh), pair('daled',dalAw,dalAh)]),

  lesson(1,'tzeirei','Tzeirei','ֵ','ay','אֵ',['tzeirei','ay'],[
    pair('mem',['מֵ','may','may'],memEh),pair('daled',['דֵּ','day','day'],dalEh)]),
  lesson(1,'cholam','Cholam','ֹ','oh','אוֹ',['cholam','oh'],[
    pair('mem',['מוֹ','moh','moh'],['מוּ','moo','moo']),pair('daled',['דֹּ','doh','doh'],dalAw)]),
  lesson(1,'kubutz','Kubutz','ֻ','oo','אֻ',['kubutz','oo'],[
    pair('mem',['מֻ','moo','moo'],memEh),pair('daled',['דֻּ','doo','doo'],dalEe)]),
  lesson(1,'shuruk','Shuruk','ּ','oo','אוּ',['shuruk','oo'],[
    pair('mem',['מוּ','moo','moo'],['מוֹ','moh','moh']),pair('daled',['דּוּ','doo','doo'],['דּוֹ','doh','doh'])]),

  lesson(2,'shvana','Shva Na','ְ','quick uh','דְּ',['shvana','hintna'],[
    pair('daled',['דְּ','shvad','duh'],dalAw),pair('gimmel',['גְּ','shvag','guh'],['גַּ','ga','gah'])]),
  lesson(2,'shvanach','Shva Nach','ְ','quiet','מִגְ',['shvanach','hintsilent'],[
    pair(null,['מִגְ','mig','mig'],['מִגָ','migaw','mig-aw']),pair(null,['יַלְ','yal','yahl'],['יַלַ','yalah','yah-lah'])]),
  lesson(2,'katan','Kamatz Katan','ׇ','short aw','בׇּטְ',['kamatz','katan','shorto'],[
    pair(null,['בׇּטְ','bawt','bawt'],['בִּיט','beet','beet']),pair(null,['אׇזְ','awz','awz'],['אִזְ','iz','iz'])]),

  lesson(3,'chatafpatach','Chataf Patach','ֲ','quick ah','אֲ',['chataf','patach','quick'],[
    pair('aleph',ah,eh),pair('ches',['חֲ','cha','chah'],['חֳ','chaw','chaw'])]),
  lesson(3,'chatafsegol','Chataf Segol','ֱ','quick eh','אֱ',['chataf','segol','quick'],[
    pair('aleph',eh,aw),pair('hey',['הֱ','heh','heh'],['הֲ','hah','hah'])]),
  lesson(3,'chatafkamatz','Chataf Kamatz','ֳ','quick aw','אֳ',['chataf','kamatz','shorto'],[
    pair('aleph',aw,ah),pair('ches',['חֳ','chaw','chaw'],['חֲ','cha','chah'])])
];
const word = (vowel, id, name, first, last, one, two) =>
  ({vowel,id,name,parts:[first,last].map(s=>s.normalize('NFC')),sounds:[one,two]});

// Keep existing IDs so a learner's original six picture matches still count.
// Divide words into two tap targets. Keep the yud of chirik malei, the vav
// of cholam or shuruk, and each silent shva with the sound it belongs to.
export const WORDS = [
  word('patach','daf','Page','דַּ','ף','da','f'),
  word('patach','gal','Wave','גַּ','ל','ga','l'),
  word('patach','har','Mountain','הַ','ר','ha','r'),
  word('patach','bas','Daughter','בַּ','ת','ba','s'),
  word('patach','bayis','House','בַּ','יִת','ba','yis'),
  word('chirik','pil','Elephant','פִּי','ל','pi','l'),
  word('chirik','shir','Song','שִׁי','ר','shi','r'),
  word('chirik','kis','Pocket','כִּי','ס','ki','s'),
  word('segol','degel','Flag','דֶּ','גֶל','de','gel'),
  word('segol','shemesh','Sun','שֶׁ','מֶשׁ','she','mesh'),
  word('segol','deles','Door','דֶּ','לֶת','de','les'),
  word('kamatz','dag','Fish','דָּ','ג','daw','g'),
  word('kamatz','yad','Hand','יָ','ד','yaw','d'),
  word('tzeirei','ner','Candle','נֵ','ר','nay','r'),
  word('tzeirei','etz','Tree','עֵ','ץ','ay','ts'),
  word('tzeirei','ben','Son','בֵּ','ן','bay','n'),
  word('tzeirei','lev','Heart','לֵ','ב','lay','v'),
  word('tzeirei','sefer','Book','סֵ','פֶר','say','fer'),
  word('cholam','kos','Cup','כּוֹ','ס','koh','s'),
  word('cholam','dov','Bear','דֹּ','ב','doh','v'),
  word('cholam','or','Light','אוֹ','ר','oh','r'),
  word('kubutz','sulam','Ladder','סֻ','לָּם','su','lawm'),
  word('kubutz','sukkah','Sukkah','סֻ','כָּה','su','kaw'),
  word('shuruk','sus','Horse','סוּ','ס','su','s'),
  word('shuruk','lul','Chicken coop','לוּ','ל','lu','l'),
  word('shuruk','toos','Strawberry','תּוּ','ת','tu','s'),
  word('shvana','devash','Honey','דְּ','בַשׁ','shvad','vash'),
  word('shvana','gedi','Baby goat','גְּ','דִי','shvag','di'),
  word('shvanach','migdal','Tower','מִגְ','דָּל','mig','dal'),
  word('shvanach','yalda','Girl','יַלְ','דָּה','yal','daw'),
  word('katan','ozni','My ear','אׇזְ','נִי','awz','ni'),
  word('katan','botnim','Peanuts','בׇּטְ','נִים','bawt','nim'),
  word('chatafpatach','chamor','Donkey','חֲ','מוֹר','cha','mor'),
  word('chatafpatach','ari','Lion','אֲ','רִי','shorta','ri'),
  word('chatafsegol','egoz','Nut','אֱ','גוֹז','shorte','goz'),
  word('chatafsegol','emes','Truth','אֱ','מֶת','shorte','mes'),
  word('chatafkamatz','oniyah','Ship','אֳ','נִיָּה','shorto','niyah'),
  word('chatafkamatz','choli','Illness','חֳ','לִי','chaw','li')
];
function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Each hunt samples six words, preferring pictures the player has seen
// least often. Lesson rounds cover every word for that nekudah.
export function readingRound(id, random = Math.random, progress = {}) {
  const v = VOWELS.find(x => x.id === id);
  if (!v && id !== 'hunt') throw new RangeError('Unknown lesson');
  const tries = w => progress.words?.[w.id]?.tries || 0;
  const steps = [], words = v ? WORDS.filter(w => w.vowel === id) :
    shuffle(WORDS,random).sort((a,b) => tries(a) - tries(b)).slice(0,6);
  if (v) {
    for (const [target, other] of v.models) {
      steps.push({ kind:'blend', v, target });
      steps.push({ kind:'listen', v, target, choices:shuffle([target,other],random) });
    }
    words.forEach(word => steps.push({kind:'build',word}));
  }
  for (const word of shuffle(words, random)) {
    // Avoid ambiguous alternatives such as daughter vs girl or nut vs peanuts.
    const confusable = ['bas yalda ben','egoz botnim','or shemesh ner','bayis sukkah lul'].find(group=>group.split(' ').includes(word.id));
    const ok = w => w !== word && !confusable?.split(' ').includes(w.id);
    const same = shuffle(words.filter(ok),random);
    const others = shuffle(WORDS.filter(w=>ok(w) && !words.includes(w)),random);
    const options = [word,same[0] || others.pop(),others.pop()];
    steps.push({kind:'picture', word, choices:shuffle(options,random)});
  }
  return steps;
}
