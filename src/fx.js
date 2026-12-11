import * as THREE from 'three';
import { TAU, lerp, rand } from './util.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

// One InstancedMesh refilled every frame: begin() / push() / end().
export class Batch {
  constructor(geo, mat, max, colors = false) {
    // (made empty, then given room for max: three fills every place of a new InstancedMesh with a matrix, one by one,
    // over 37,000 at each battle start for its batches; only the places pushed are ever drawn)
    this.mesh = new THREE.InstancedMesh(geo, mat, 0);
    this.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(max * 16), 16);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    if (colors) {
      this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
      this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    this.max = max;
    this.n = 0;
    this.mesh.count = 0;
  }
  begin() {
    this.n = 0;
  }
  push(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
    if (this.n >= this.max) return -1;
    _e.set(rx, ry, rz, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    this.mesh.setMatrixAt(this.n, _m);
    return this.n++;
  }
  color(i, r, g, b) {
    if (i < 0) return;
    const a = this.mesh.instanceColor.array;
    a[i * 3] = r;
    a[i * 3 + 1] = g;
    a[i * 3 + 2] = b;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

export class Particles {
  constructor(scene, max) {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.batch = new Batch(geo, mat, max, true);
    scene.add(this.batch.mesh);
    this.p = [];
    this.max = max;
    this._c = new THREE.Color();
    this.gain = 1; // how bright the sparks are (the mission lowers it when the screen gets busy)
  }
  burst(x, y, z, color, n, speed = 5, size = 0.14, life = 0.5, up = 2) {
    const c = typeof color === 'number' ? this._c.set(color) : color;
    for (let i = 0; i < n && this.p.length < this.max; i++) {
      const a = Math.random() * TAU, s = speed * (0.3 + Math.random() * 0.7);
      const l = life * (0.6 + Math.random() * 0.6);
      this.p.push({
        x, y, z, vx: Math.cos(a) * s, vy: up * (0.5 + Math.random()), vz: Math.sin(a) * s,
        life: l, max: l, size: size * (0.6 + Math.random() * 0.8), r: c.r, g: c.g, b: c.b,
      });
    }
  }
  update(dt) {
    const b = this.batch;
    b.begin();
    let w = 0;
    for (let i = 0; i < this.p.length; i++) {
      const q = this.p[i];
      q.life -= dt;
      if (q.life <= 0) continue;
      q.vy -= 7 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.y < 0.05) {
        q.y = 0.05;
        q.vy *= -0.3;
        q.vx *= 0.7;
        q.vz *= 0.7;
      }
      const k = q.life / q.max;
      const idx = b.push(q.x, q.y, q.z, 0, q.size * (0.3 + 0.7 * k));
      const g = k * 1.7 * this.gain;
      b.color(idx, q.r * g, q.g * g, q.b * g);
      this.p[w++] = q;
    }
    this.p.length = w;
    b.end();
  }
}

export class Lightning {
  constructor(scene, maxSeg = 500) {
    this.pos = new Float32Array(maxSeg * 6);
    this.geo = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(this.pos, 3);
    attr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', attr);
    this.geo.setDrawRange(0, 0);
    this.mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(0x9aa8ff).multiplyScalar(1.8), transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.lines = new THREE.LineSegments(this.geo, this.mat);
    this.lines.frustumCulled = false;
    scene.add(this.lines);
    this.bolts = [];
    this.maxFloats = maxSeg * 6;
  }
  add(points, life = 0.14) {
    const segs = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1];
      const n = 6;
      let px = a[0], py = a[1], pz = a[2];
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        let x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], t);
        if (k < n) {
          x += rand(-0.35, 0.35);
          y += rand(-0.25, 0.25);
          z += rand(-0.35, 0.35);
        }
        segs.push(px, py, pz, x, y, z);
        px = x; py = y; pz = z;
      }
    }
    this.bolts.push({ segs, life });
  }
  update(dt) {
    let n = 0;
    const keep = [];
    for (const b of this.bolts) {
      b.life -= dt;
      if (b.life <= 0) continue;
      keep.push(b);
      for (let i = 0; i < b.segs.length && n < this.maxFloats; i++) this.pos[n++] = b.segs[i];
    }
    this.bolts = keep;
    this.geo.setDrawRange(0, n / 3);
    this.geo.attributes.position.needsUpdate = true;
  }
}

export class Rings {
  constructor(scene, count = 8) {
    this.pool = [];
    this.gain = 1;
    const geo = new THREE.RingGeometry(0.93, 1, 56).rotateX(-Math.PI / 2); // (a fine ring: the band was 18% of its radius, a wide wash of light when large)
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide,
      }));
      m.visible = false;
      scene.add(m);
      this.pool.push({ m, t: 0, dur: 0, r: 0 });
    }
  }
  spawn(x, z, r, color, dur = 0.4, y = 0.15) {
    const s = this.pool.find((p) => !p.m.visible) || this.pool[0];
    s.m.visible = true;
    s.t = 0;
    s.dur = dur;
    s.r = r;
    s.m.position.set(x, y, z);
    s.m.material.color.set(color).multiplyScalar(1.5 * this.gain);
  }
  update(dt) {
    for (const s of this.pool) {
      if (!s.m.visible) continue;
      s.t += dt;
      const k = s.t / s.dur;
      if (k >= 1) {
        s.m.visible = false;
        continue;
      }
      const sc = s.r * (0.15 + 0.85 * Math.sqrt(k));
      s.m.scale.set(sc, 1, sc);
      s.m.material.opacity = 1 - k;
    }
  }
}

// Damage numbers and feat words, drawn in the battle's own picture: one InstancedMesh of small quads
// that face the camera, one per character, from a sheet of glyphs made once. They were web-page
// elements laid over the game (40 of them, each its own layer): on the iPhone, in a busy fight, that
// layer and the HUD cost every late frame there was (17% of frames late with them, none without;
// measured 2026-12-04). A character keeps the same size on screen wherever it stands.
const GLYPHS = "0123456789-+ ABCDEFGHIJKLMNOPQRSTUVWXYZ!'.";
const GCOLS = 8, GROWS = 6, GW = 56, GH = 72;
const NUM_WHITE = new THREE.Color(0xffffff), NUM_CRIT = new THREE.Color(0xffd84d), NUM_HURT = new THREE.Color(0xff5a6e);
// the sheet of glyphs never changes: drawn once and kept for every battle (one built per battle was never freed)
let glyphSheet = null;
function glyphTexture() {
  if (glyphSheet) return glyphSheet;
  const cv = document.createElement('canvas');
  cv.width = GCOLS * GW;
  cv.height = GROWS * GH;
  const g = cv.getContext('2d');
  g.font = '900 46px system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (let i = 0; i < GLYPHS.length; i++) {
    const x = ((i % GCOLS) + 0.5) * GW, y = (Math.floor(i / GCOLS) + 0.5) * GH + 2;
    // a dark edge round each white character: it reads over any ground, and a tint leaves the edge dark
    g.lineWidth = 9;
    g.strokeStyle = 'rgba(0,0,0,0.85)';
    g.strokeText(GLYPHS[i], x, y);
    g.fillStyle = '#fff';
    g.fillText(GLYPHS[i], x, y);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  return (glyphSheet = tex);
}
// the sheet made and sent to the graphics chip while the game loads: its first sending (cleaned on Apple devices,
// texfix.js) took 68 ms of the visit's first battle on an iPhone
export function warmGlyphs(renderer) {
  try {
    renderer.initTexture(glyphTexture());
  } catch (e) { /* sent with the first battle, as before */ }
}
export class Numbers {
  constructor(scene, max = 320) {
    const tex = glyphTexture();
    this.max = max;
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.info = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); // offset along the word, glyph, size (px), opacity
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    for (const a of [this.pos, this.info, this.col]) a.setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    geo.index = quad.index;
    geo.setAttribute('position', quad.attributes.position);
    geo.setAttribute('uv', quad.attributes.uv);
    geo.setAttribute('aPos', this.pos);
    geo.setAttribute('aInfo', this.info);
    geo.setAttribute('aCol', this.col);
    geo.instanceCount = 0;
    this.px = new THREE.Vector2(2 / 400, 2 / 800);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: tex }, uPx: { value: this.px } },
      transparent: true, depthTest: false, depthWrite: false, fog: false,
      vertexShader: `attribute vec3 aPos; attribute vec4 aInfo; attribute vec3 aCol; uniform vec2 uPx; varying vec2 vUv; varying vec4 vCol;
        void main() {
          vec4 c = projectionMatrix * viewMatrix * vec4(aPos, 1.0);
          float h = aInfo.z * ${(GH / 46).toFixed(4)}, w = h * ${(GW / GH).toFixed(4)};
          c.xy += vec2(position.x * w + aInfo.x * aInfo.z * 0.64, position.y * h) * uPx * c.w;
          gl_Position = c;
          float col = mod(aInfo.y, ${GCOLS}.0), row = floor(aInfo.y / ${GCOLS}.0);
          vUv = vec2((col + uv.x) / ${GCOLS}.0, 1.0 - (row + 1.0 - uv.y) / ${GROWS}.0);
          vCol = vec4(aCol, aInfo.w);
        }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec4 vCol;
        void main() { vec4 t = texture2D(uMap, vUv); gl_FragColor = vec4(t.rgb * vCol.rgb, t.a * vCol.a); }`,
    });
    this.geo = geo;
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 60;
    scene.add(this.mesh);
  }
  // list: the mission's floaters ({ x, y, z, text, crit, t }); w, h: the view's size in CSS pixels
  set(list, w, h) {
    this.px.set(2 / Math.max(1, w), 2 / Math.max(1, h));
    const P = this.pos.array, I = this.info.array, C = this.col.array;
    let n = 0;
    for (const f of list) {
      const text = f.text, len = text.length, k = f.t / 0.75;
      const c = f.crit === 'hurt' ? NUM_HURT : f.crit ? NUM_CRIT : NUM_WHITE;
      const size = f.crit === 'hurt' ? 16 : f.crit ? 19 * (1.25 - Math.min(0.25, k)) : 13;
      const op = 1 - k * k, y = f.y + f.t * 1.6;
      for (let i = 0; i < len && n < this.max; i++) {
        const gi = GLYPHS.indexOf(text[i]);
        if (gi < 0 || text[i] === ' ') continue;
        P[n * 3] = f.x; P[n * 3 + 1] = y; P[n * 3 + 2] = f.z;
        I[n * 4] = i - (len - 1) / 2; I[n * 4 + 1] = gi; I[n * 4 + 2] = size; I[n * 4 + 3] = op;
        C[n * 3] = c.r; C[n * 3 + 1] = c.g; C[n * 3 + 2] = c.b;
        n++;
      }
    }
    this.geo.instanceCount = n;
    if (n) this.pos.needsUpdate = this.info.needsUpdate = this.col.needsUpdate = true;
  }
}
