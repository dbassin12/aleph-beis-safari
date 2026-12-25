// How the narrator's lines are put together. A letter's name and its animal's name are recordings of their own, each in a few versions,
// so picking a better one on the grown-ups' page changes every line that says it. No screen and no sound here, so it can be tested on its own.

// Most of the animals start with the letter. In these it comes later in the word, and the narrator says so.
export const WHERE = { veis: 'at-the-end', chaf: 'in-the-middle', fei: 'near-the-end', saf: 'at-the-end',
  chafs: 'at-the-end', mems: 'at-the-end', nuns: 'at-the-end', feis: 'at-the-end', tzadis: 'at-the-end' };

/** The recordings that make up a line, in the order they play; a number is a pause, in seconds.
 *  `pick` is given 'name-beis' or 'animal-beis' and answers with the version to use. */
export function parts(key, pick) {
  const cut = key.indexOf('-'), kind = key.slice(0, cut), id = key.slice(cut + 1);
  const name = `name-${id}-${pick(`name-${id}`)}`, animal = `animal-${id}-${pick(`animal-${id}`)}`;
  switch (kind) {
    case 'ask': return ['find', 0.03, name];
    case 'where': return ['wheres', 0.03, name];
    case 'thats': return ['thats', 0.03, name];
    case 'pair': return [name, 0.3, animal];
    case 'go': return ['yes', 0.15, name, 0.25, `to-${id}`];
    case 'fact': return WHERE[id] ? [animal, 0.4, `the-${id}`, 0.45, WHERE[id], 0.3, animal, 0.35, name, 0.5, `fact-${id}`] : [animal, 0.4, `fact-${id}`];
    default: return [key];
  }
}
