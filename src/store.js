// The Store: heroes and costumes, bought with rubies. Rubies are earned only by playing (see
// RUBY in data.js); nothing in the game is sold for money.
import * as Save from './save.js';
import * as Tel from './telemetry.js';
import { HEROES, COSTUMES } from './data.js';

// what an item is: a hero or a costume
function item(kind, id) {
  return kind === 'hero' ? HEROES[id] : COSTUMES[id];
}
export function owned(save, kind, id) {
  return kind === 'hero' ? save.heroes.includes(id) : save.costumes.includes(id);
}

export function buyWithRubies(app, kind, id) {
  const S = app.save, it = item(kind, id);
  if (!it || !it.price) return { ok: false, why: 'Not for sale.' };
  if (owned(S, kind, id)) return { ok: false, why: 'Already yours.' };
  if (S.rubies < it.price) return { ok: false, why: `You need ${it.price - S.rubies} more ♦. Keep playing: every battle brings some.` };
  S.rubies -= it.price;
  if (kind === 'hero') S.heroes.push(id);
  else S.costumes.push(id);
  Save.save();
  // (counted: a hero taken for rubies; tried first today, or not)
  if (kind === 'hero') Tel.ev(S.trials && S.trials[id] ? 'unlockt' : 'unlock');
  return { ok: true };
}
