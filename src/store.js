// The Store: heroes (and costumes) bought with rubies, and ruby packs for real money.
// Real-money packs stay closed until a payment provider is set up. Then the flow must be:
// the game opens the provider's checkout for a pack, tied to the player's account; the
// provider tells our server (a webhook) the payment went through; the server credits the
// rubies to the account; the game picks them up with the account save. The page alone must
// never grant paid rubies.
import * as Save from './save.js';
import { HEROES, COSTUMES } from './data.js';

export const PAYMENTS = {
  provider: null, // e.g. 'stripe', once an account is set up
  checkoutUrl: '', // the server route that starts a checkout for ?pack=<id>
};
export const moneyOpen = () => !!(PAYMENTS.provider && PAYMENTS.checkoutUrl);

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
  if (S.rubies < it.price) return { ok: false, why: `You need ${it.price - S.rubies} more ♦.` };
  S.rubies -= it.price;
  if (kind === 'hero') S.heroes.push(id);
  else S.costumes.push(id);
  Save.save();
  return { ok: true };
}

export function buyPack(app, id) {
  if (!moneyOpen()) return { ok: false, why: 'Ruby packs open soon. Until then, rubies are earned in play.' };
  location.href = `${PAYMENTS.checkoutUrl}?pack=${encodeURIComponent(id)}`;
  return { ok: true };
}
