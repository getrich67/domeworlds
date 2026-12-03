// The light-ship's look as the player has it (data.js SHIP): which paints, wings and trails are
// theirs (free, earned by a goal's measure, or bought), and the look to draw (anything not owned
// falls back to the first of its kind).
import { SHIP, SHIP_DEFAULT } from './data.js';
import { value } from './goals.js';

export const SLOTS = ['paint', 'wing', 'trail'];

export function shipOwns(S, slot, id) {
  const it = SHIP[slot] && SHIP[slot][id];
  if (!it) return false;
  if (!it.price && !it.need) return true;
  if ((S.shipOwned || []).includes(slot + ':' + id)) return true;
  return !!it.need && value(it.need, S) >= it.need.n;
}

// how far along an earned look is (0..n)
export const shipProgress = (S, it) => Math.min(it.need.n, value(it.need, S));

export function shipLook(S) {
  const ids = { ...SHIP_DEFAULT };
  for (const k of SLOTS) if (S && S.shipLook && shipOwns(S, k, S.shipLook[k])) ids[k] = S.shipLook[k];
  return { ids, paint: SHIP.paint[ids.paint], wing: ids.wing, trail: SHIP.trail[ids.trail] };
}
