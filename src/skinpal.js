// A Domeworlds costume over a hero brought from Sealwatch (tools/port-sw.mjs). Such a hero paints its colours into
// its mesh as it is built, from its own colour table (K0), so a costume recolours it there: each of the costume's
// colours (Domeworlds' palette keys: armor, gold, suit, hair, cape, glow, ...) takes the place of the hero's colour it
// stands for (ROLE, read by the port from the hero's classic Domeworlds model, where the same keys were used). A
// colour's own tones (its name with 2, 3, Hi or Dk: armor2, coat3, bronzeHi) follow it, keeping the relation they
// have to it in the hero's own table, unless the costume names them too.
import * as THREE from 'three';

const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color();
const isTone = (r, k) => k.length > r.length && k.startsWith(r) && /^(2|3|Hi|Dk)$/.test(k.slice(r.length));
const ratio = (x, y) => (x > 0.004 ? y / x : 1);

export function skinPalette(K0, cos, ROLE) {
  const p = cos && cos.pal;
  if (!p) return K0;
  const K = { ...K0 }, set = new Set();
  for (const key in ROLE) {
    const role = ROLE[key];
    if (p[key] != null && K0[role] != null) { K[role] = p[key]; set.add(role); }
  }
  for (const role of [...set]) {
    for (const k in K0) {
      if (set.has(k) || !isTone(role, k)) continue;
      _a.set(K0[role]); _b.set(K0[k]); _c.set(K[role]);
      _c.setRGB(Math.min(1, _c.r * ratio(_a.r, _b.r)), Math.min(1, _c.g * ratio(_a.g, _b.g)), Math.min(1, _c.b * ratio(_a.b, _b.b)));
      K[k] = _c.getHex();
    }
  }
  return K;
}
