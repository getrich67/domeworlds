import * as THREE from 'three';

export const TAU = Math.PI * 2;
// the points a world's strike fires from (strike.js): each map's decor records its landmark's tops here as it is
// built ([x, y, z, size], size for the glow over it); models.buildArena clears the list first and hands the battle a
// copy (arena.tops). A landmark that moves (Maldek's ghost fleet) gives its object and the top's offset from it.
export const LANDMARK_TOPS = [];
export function markTop(x, y, z, size = 10, obj = null, off = null) {
  LANDMARK_TOPS.push([x, y, z, size, obj, off]);
}
let _dot = null;
export function softDot() {
  if (_dot) return _dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  _dot = new THREE.CanvasTexture(c);
  _dot.colorSpace = THREE.SRGBColorSpace;
  return _dot;
}
export function fmtNum(n) {
  n = Math.floor(+n || 0);
  if (n < 1000) return String(n);
  const short = (v, d) => String(Math.floor(v * 10 ** d) / 10 ** d);
  if (n < 1e6) return short(n / 1e3, n < 1e5 ? 1 : 0) + 'K';
  if (n < 1e9) return short(n / 1e6, n < 1e8 ? 1 : 0) + 'M';
  return short(n / 1e9, 1) + 'B';
}
// an exact whole number with thousands marks (12,345): for scores, where every point counts
export const fmtInt = (n) => Math.floor(+n || 0).toLocaleString('en-US');
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
// how much to zoom for one wheel event: a mouse notch is about 12%, a trackpad's small steps are small
export const wheelFactor = (e, k = 0.0011) => Math.exp(clamp((e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) || 0, -240, 240) * k);
export const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function weightedPick(obj) {
  let total = 0;
  for (const k in obj) total += obj[k];
  let r = Math.random() * total;
  for (const k in obj) {
    r -= obj[k];
    if (r <= 0) return k;
  }
  return Object.keys(obj)[0];
}

export function angleLerp(a, b, t) {
  const d = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return a + d * t;
}

export function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + String(r).padStart(2, '0');
}

// ---- deterministic value noise -------------------------------------------
function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2;
    a *= 0.5;
  }
  return s;
}

// ---- geometry helpers -----------------------------------------------------
// A "part" is one primitive with its own colour and transform. mergeParts bakes
// many parts into a single vertex-coloured geometry (one draw call, instancable).
export function glow(hex, k = 3) {
  return new THREE.Color(hex).multiplyScalar(k);
}
export function part(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  return { geo, color, pos, rot, scale };
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

export function mergeParts(parts) {
  const positions = [], normals = [], colors = [];
  const c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    _e.set(p.rot[0], p.rot[1], p.rot[2]);
    _q.setFromEuler(_e);
    _p.set(p.pos[0], p.pos[1], p.pos[2]);
    _s.set(p.scale[0], p.scale[1], p.scale[2]);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);
    const pa = g.attributes.position.array;
    const na = g.attributes.normal.array;
    if (p.color instanceof THREE.Color) c.copy(p.color);
    else c.set(p.color);
    for (let i = 0; i < pa.length; i += 3) {
      positions.push(pa[i], pa[i + 1], pa[i + 2]);
      normals.push(na[i], na[i + 1], na[i + 2]);
      colors.push(c.r, c.g, c.b);
    }
    g.dispose();
    p.geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  out.computeBoundingSphere();
  return out;
}

// Static pieces that look the same are drawn as one. Every direct child of root that is a plain
// mesh with no children of its own (and not in keep) is grouped by its material's look, and each
// group of two or more becomes one mesh with the first one's material. The map has hundreds of
// such pieces; older phones choke on the draw calls, not on the triangles.
const colKey = (c) => (c ? c.r.toFixed(4) + ',' + c.g.toFixed(4) + ',' + c.b.toFixed(4) : '');
// a plain coloured material (no texture, no vertex colours): pieces that differ only in this
// colour can still be one mesh, with the colour moved into the vertices
const tintable = (m) => !m.vertexColors && !m.map && m.color && (m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial);
function lookKey(o) {
  const m = o.material;
  return [m.type, tintable(m) ? 'tint' : colKey(m.color), colKey(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, m.vertexColors, m.flatShading,
    m.transparent, m.opacity, m.side, m.blending, m.depthWrite, m.depthTest, m.fog, m.toneMapped, m.wireframe, m.alphaTest,
    m.map ? m.map.uuid : '', m.customProgramCacheKey(), o.renderOrder, o.castShadow, o.receiveShadow, o.layers.mask].join('|');
}
// live: materials the game changes as it runs (their pieces merge only with each other, keeping
// the material itself)
export function bakeStatic(root, keep = [], live = []) {
  const skip = new Set(keep), alive = new Set(live);
  const buckets = new Map();
  for (const o of root.children) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || skip.has(o)) continue;
    const m = o.material, g = o.geometry;
    // (geometry groups only matter with several materials; a part drawn only in part is left alone)
    if (!m || Array.isArray(m) || !m.visible || m.isShaderMaterial || g.drawRange.start || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length) continue;
    const k = alive.has(m) ? 'live|' + m.uuid + '|' + o.renderOrder + '|' + o.layers.mask : lookKey(o);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  }
  let saved = 0;
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    let m = list[0].material;
    const tint = tintable(m) && list.some((o) => !o.material.color.equals(m.color));
    // the attributes every piece has (uv only where a texture needs it)
    let names = Object.keys(list[0].geometry.attributes);
    for (const o of list) names = names.filter((n) => o.geometry.attributes[n] && o.geometry.attributes[n].itemSize === list[0].geometry.attributes[n].itemSize);
    if (!m.map) names = names.filter((n) => n !== 'uv');
    if (tint) names = names.filter((n) => n !== 'color');
    if (!names.includes('position') || (m.vertexColors && !names.includes('color'))) continue;
    const indexed = list.every((o) => o.geometry.index);
    const geos = list.map((o) => {
      o.updateMatrix();
      const g = o.geometry.clone().applyMatrix4(o.matrix);
      return indexed ? g : g.index ? g.toNonIndexed() : g;
    });
    const out = new THREE.BufferGeometry();
    for (const n of names) {
      const size = geos[0].attributes[n].itemSize;
      const arr = new Float32Array(geos.reduce((s, g) => s + g.attributes[n].count * size, 0));
      let at = 0;
      for (const g of geos) {
        const a = g.attributes[n];
        for (let i = 0; i < a.count; i++) for (let j = 0; j < size; j++) arr[at++] = a.getComponent(i, j);
      }
      out.setAttribute(n, new THREE.BufferAttribute(arr, size, geos[0].attributes[n].normalized));
    }
    if (indexed) {
      const total = geos.reduce((s, g) => s + g.index.count, 0), verts = geos.reduce((s, g) => s + g.attributes.position.count, 0);
      const idx = verts > 65535 ? new Uint32Array(total) : new Uint16Array(total);
      let at = 0, base = 0;
      for (const g of geos) {
        for (let i = 0; i < g.index.count; i++) idx[at++] = g.index.getX(i) + base;
        base += g.attributes.position.count;
      }
      out.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    if (tint) {
      // each piece's colour in its vertices, under a white copy of the material (shader patches kept)
      const arr = new Float32Array(geos.reduce((s, g) => s + g.attributes.position.count * 3, 0));
      let at = 0;
      geos.forEach((g, i) => {
        const c = list[i].material.color;
        for (let k = 0; k < g.attributes.position.count; k++) {
          arr[at++] = c.r;
          arr[at++] = c.g;
          arr[at++] = c.b;
        }
      });
      out.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      const nm = m.clone();
      nm.onBeforeCompile = m.onBeforeCompile;
      nm.customProgramCacheKey = m.customProgramCacheKey;
      nm.vertexColors = true;
      nm.color.setRGB(1, 1, 1);
      m = nm;
    }
    out.computeBoundingSphere();
    out.computeBoundingBox();
    const mesh = new THREE.Mesh(out, m);
    mesh.renderOrder = list[0].renderOrder;
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = list[0].receiveShadow;
    mesh.layers.mask = list[0].layers.mask;
    for (const o of list) root.remove(o); // (their geometry may be shared, so it is not disposed)
    for (const g of geos) g.dispose();
    root.add(mesh);
    saved += list.length - 1;
  }
  return saved;
}

// shapes and surfaces kept from one battle to the next (a hero built once and handed out as copies: see models.js
// the remade heroes); disposeTree leaves them, so their shaders stay built
export const KEEP = new WeakSet();
export function disposeTree(root) {
  root.traverse((o) => {
    // a light's shadow picture (2048 square on a battle's sun) and a moving body's bone picture were never freed, so
    // each battle left them behind. Freed here; three makes them again if the light or body is used once more
    if (o.isLight && o.shadow && o.shadow.map) {
      if (o.shadow.map.depthTexture) o.shadow.map.depthTexture.dispose();
      o.shadow.dispose();
      o.shadow.map = null;
    }
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
    if (o.geometry && !KEEP.has(o.geometry)) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (KEEP.has(m)) continue;
        if (m.map) m.map.dispose();
        // (a shader of our own is not disposed: three gives a shader's code a new number once the last material using
        // it is disposed, so the next map or battle compiled the same code again, some 30 shaders every time a battle
        // ended. Left alone, the code keeps its number and the compiled shader is reused. Its uniform pictures were
        // never disposed here, as before)
        if (m.isShaderMaterial) continue;
        m.dispose();
      }
    }
  });
}

// the three bars (data.js weaponBars): a dim part for now, a bright part for what the pick adds
export function wbarsMarkup(b) {
  if (!b) return '';
  const pc = (x) => Math.round(Math.max(0, Math.min(1, x)) * 100);
  const row = (label, [a, z]) => `<div><small>${label}</small><i><b class="now" style="width:${pc(a)}%"></b><b class="add" style="left:${pc(a)}%;width:${Math.max(0, pc(z) - pc(a))}%"></b></i></div>`;
  return `<div class="wbars">${row('Damage', b.dmg)}${row('Rate', b.rate)}${row('Reach', b.reach)}</div>`;
}

// the Arena's rank badge (data.js ARENA_RANKS): a shield in the rank's colour, with one to three
// chevrons for Bronze, Silver and Gold, and a crystal for Crystal (its stars, if any, under it)
export function arenaBadge(i, col, size = 44, stars = 0) {
  const chev = (y) => `<path d="M11 ${y}L20 ${y + 6}L29 ${y}" fill="none" stroke="#0b1020" stroke-opacity=".55" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const inner = i >= 3 ? '<path d="M20 11L28.5 21L20 35L11.5 21Z" fill="#fff" fill-opacity=".9"/><path d="M11.5 21H28.5M20 11L16 21L20 35L24 21Z" fill="none" stroke="#3aa9d0" stroke-width="1.2" stroke-opacity=".8"/>' : [16, 23, 30].slice(0, i + 1).map((y, k, a) => chev(y + (3 - a.length) * 3.5)).join('');
  return `<svg class="ar-badge" viewBox="0 0 40 48" width="${size}" height="${Math.round(size * 1.2)}" aria-hidden="true"><path d="M20 2L37 8V24C37 35 29 42 20 46C11 42 3 35 3 24V8Z" fill="${col}" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/><path d="M20 4.5L34.5 9.6V24C34.5 33 28 39.5 20 43V4.5Z" fill="#000" fill-opacity=".14"/>${inner}${stars ? `<text x="20" y="44.5" text-anchor="middle" font-size="7" font-weight="900" fill="#0b1020">★${stars}</text>` : ''}</svg>`;
}

// a cup for the trophy shelf (the Arena's weekly cup, data.js ARENA_CUPS): a chalice in the cup's colour
export function cupBadge(col, size = 22) {
  return `<svg class="cup-badge" viewBox="0 0 24 26" width="${size}" height="${Math.round(size * 1.08)}" aria-hidden="true"><path d="M6 3H18V8C18 12 15.5 14.5 12 14.5C8.5 14.5 6 12 6 8Z" fill="${col}" stroke="#fff" stroke-opacity=".6" stroke-width="1"/><path d="M6 5H3.2C3.2 8.5 4.6 10 6.6 10.4M18 5H20.8C20.8 8.5 19.4 10 17.4 10.4" fill="none" stroke="${col}" stroke-width="1.6"/><path d="M10.6 14.4H13.4L13.8 19H10.2Z" fill="${col}"/><rect x="7.5" y="19" width="9" height="3" rx="1" fill="${col}" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/><path d="M9 5.2V8.6C9 10.6 10 11.8 11.4 12.3" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"/></svg>`;
}
