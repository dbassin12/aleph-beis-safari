// Full safari, optional focus practice and short photo missions share one album.
import { ORDER, choices, next, LOOKALIKES } from './brain.js?v=2';
export const albumKey = id => 'aleph-beis-safari' + (id === 'first' ? '' : ':' + id);

export function safariStep(state, { focus = [], index = 0, guided = true, wish = null, rng = Math.random } = {}) {
  const selection = [...new Set(focus.filter(id => ORDER.includes(id)))];
  const target = selection[index % selection.length];
  // When all pictures have been collected, keep the reviews and bring the camera
  // back every third turn. Choose a different, less recently visited animal.
  const repeat = !wish && !target && ORDER.every(id => state.got[id]) && state.sinceTrip >= 2;
  const trip = target || (repeat && ORDER.filter(id => id !== state.lastTrip)
    .sort((a,b) => state.got[a].at - state.got[b].at)[0]);
  const step = trip ? {kind:'trip',id:trip,options:choices(state,trip,3,{rng,tricky:state.got[trip]?.s >= 2})}
    : next(state,{wish,rng});
  if (step.kind === 'trip' && !state.got[step.id] && guided) {
    step.options = choices(state,step.id,2,{rng});
    step.teach = true;
  }
  return step;
}

export function missionStep(saved, id, at) {
  const trail = Array.isArray(saved.trail) ? saved.trail.filter(x => ORDER.includes(x)).slice(-2) : [];
  const ids = [...trail, id];
  if (ids.length < 3) return { trail:ids };
  const prize = { ids, at };
  return { trail:[], missions:[...saved.missions, prize], prize };
}

// Give each closely related pair its own visual comparison and recorded cue.
const pairs = [
  ['beis','veis','middle','empty'],['kaf','chaf','middle','empty'],
  ['pei','fei','middle','empty'],['taf','saf','middle','empty'],
  ['shin','sin','rightdot','leftdot'],['hey','ches','short','joined'],
  ['daled','reish','corner','round'],['beis','kaf','compare','compare'],
  ['veis','chaf','compare','compare']
];
export function difference(id, other) {
  if (!LOOKALIKES[id]?.includes(other)) return null;
  const pair = pairs.find(([a,b]) => (a === id && b === other) || (a === other && b === id));
  if (pair) return pair[pair[0] === id ? 2 : 3];
  if (['tzadis','nuns','feis','chafs'].includes(id)) return 'long';
  return 'compare';
}
export const tip = {
  middle:'Dot in the middle', empty:'No dot inside', rightdot:'Dot on the right', leftdot:'Dot on the left',
  short:'A little gap', joined:'Both legs touch', corner:'A corner at the top', round:'A rounded top',
  long:'A long line', compare:'Look closely'
};
