// The Fire styles (Settings): how the hero's shots look and how they burst on a foe.
//   astral   Astral light: thin streaks of light in clear colours (mission.js draws these itself)
//   alien    Alien tech: round plasma bolts, red lasers (mission.js too)
//   prism    Prism cubes: little cubes of every colour, small and big, spinning; a hit sprays tiny cubes
//   ribbon   Rainbow ribbons: a bright point with a smooth tail through the rainbow; a ring and sparkles
//   darts    Crystal darts: a white crystal needle in a coloured shell; a hit scatters shards
//   star     Starlight: small stars with a white heart and a short trail; a hit flashes a four-point star
// The last four are drawn here, from a handful of instanced meshes (a draw each), whatever the number
// of shots. Every shot keeps a short ring of its last places for its tail.
import * as THREE from 'three';
import { Batch } from './fx.js';

export const FIRE_STYLES = {
  astral: { name: 'Astral light', tip: 'Thin lines of light in clear colours, chimes and a choir; star shards drop' },
  prism: { name: 'Prism cubes', tip: 'Spinning cubes of every colour, small and big; a hit sprays tiny cubes' },
  ribbon: { name: 'Rainbow ribbons', tip: 'Bright points with smooth rainbow tails; a hit leaves a ring and sparkles' },
  darts: { name: 'Crystal darts', tip: 'Sharp crystal needles, a white core in a coloured shell; a hit scatters shards' },
  star: { name: 'Starlight', tip: 'Little stars with a white heart; a hit flashes a four-pointed star' },
  alien: { name: 'Alien tech', tip: 'Plasma bolts, red lasers, laser sounds; alien guns drop' },
};
export const FIRE_ORDER = ['astral', 'prism', 'ribbon', 'darts', 'star', 'alien'];
export const fireStyleOf = (v) => (FIRE_STYLES[v] ? v : 'astral');

const TRAIL = 12; // places kept per shot for its tail
const DART_HUES = [0.52, 0.8, 0.12, 0.33];
const _c = new THREE.Color();
const hsl = (h, s, l, k) => _c.setHSL(((h % 1) + 1) % 1, s, l).multiplyScalar(k);

function spriteTex(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class FireFX {
  constructor(scene) {
    const basic = () => new THREE.MeshBasicMaterial({ color: 0xffffff });
    const add = (o = {}) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
    const orbTex = spriteTex((g) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.16, 'rgba(255,255,255,1)');
      gr.addColorStop(0.24, 'rgba(255,255,255,0.55)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.12)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    });
    const starTex = spriteTex((g) => {
      g.translate(64, 64);
      for (const [len, w, a] of [[62, 7, 0], [62, 7, Math.PI / 2], [34, 4, Math.PI / 4], [34, 4, -Math.PI / 4]]) {
        g.save();
        g.rotate(a);
        const gr = g.createLinearGradient(0, -len, 0, len);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.5, 'rgba(255,255,255,1)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(0, -len);
        g.lineTo(w, 0);
        g.lineTo(0, len);
        g.lineTo(-w, 0);
        g.closePath();
        g.fill();
        g.restore();
      }
    });
    const quad = new THREE.PlaneGeometry(1, 1);
    this.cubes = new Batch(new THREE.BoxGeometry(1, 1, 1), basic(), 2400, true);
    this.cubeGlow = new Batch(new THREE.BoxGeometry(1, 1, 1), add({ opacity: 0.35 }), 600, true);
    this.darts = new Batch(new THREE.OctahedronGeometry(1, 0), basic(), 900, true);
    this.shell = new Batch(new THREE.OctahedronGeometry(1, 0), add({ opacity: 0.55 }), 600, true);
    this.segs = new Batch(new THREE.BoxGeometry(1, 1, 1), add({ opacity: 0.9 }), 3000, true);
    this.rings = new Batch(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), add({ opacity: 0.8, side: THREE.DoubleSide }), 80, true);
    this.orbs = new Batch(quad, add({ map: orbTex }), 1500, true);
    this.stars = new Batch(quad, add({ map: starTex }), 160, true);
    this.all = [this.cubes, this.cubeGlow, this.darts, this.shell, this.segs, this.rings, this.orbs, this.stars];
    for (const b of this.all) {
      b.mesh.renderOrder = 3;
      scene.add(b.mesh);
    }
    this.bits = [];
    this.n = 0;
    this._e = new THREE.Euler();
  }

  // a shot's own look, given once: its colour, its size, its spin; and the ring for its tail
  prep(s, style, clock) {
    const id = ++this.n;
    s.fx = style;
    s.fxid = id;
    s.fxspin = Math.random() * 6;
    // (sized for the battle's camera, further off than the test page's)
    s.fxsize = style === 'prism' ? [0.22, 0.32, 0.44][id % 3] * (s.big ? 1.4 : 1) : 1.4 * (s.big ? 1.35 : 1);
    s.fxh = style === 'prism' ? (id * 0.137) % 1 : style === 'darts' ? DART_HUES[id % 4] : (clock * 0.25 + id * 0.03) % 1;
    s.tr = new Float32Array(TRAIL * 2);
    s.trn = 0;
  }

  // the shots of this frame (the ones mission.js leaves to the style), and every hit's bits
  draw(shots, style, clock, camera, dt) {
    for (const b of this.all) b.begin();
    const e = this._e.setFromQuaternion(camera.quaternion, 'YXZ');
    const cx = e.x, cy = e.y;
    for (const s of shots) {
      if (s.life <= 0 || s.src === 'beacon') continue;
      if (s.fx !== style) this.prep(s, style, clock);
      // the tail: the newest place first
      const T = s.tr;
      T.copyWithin(2, 0, TRAIL * 2 - 2);
      T[0] = s.x;
      T[1] = s.z;
      s.trn = Math.min(TRAIL, s.trn + 1);
      s.fxspin += dt * 9;
      const g = Math.min(1, 0.3 + (1.1 - s.life) * 7); // it grows out of the hero
      const yaw = Math.atan2(s.vx, s.vz), h = s.fxh, y = s.y;
      if (style === 'prism') {
        const k = s.fxsize * g;
        let i = this.cubes.push(s.x, y, s.z, s.fxspin * 0.7, k, k, k, s.fxspin);
        hsl(h, 1, 0.5, 1.15);
        this.cubes.color(i, _c.r, _c.g, _c.b);
        i = this.cubeGlow.push(s.x, y, s.z, s.fxspin * 0.7, k * 1.35, k * 1.35, k * 1.35, s.fxspin);
        hsl(h, 1, 0.5, 0.35);
        this.cubeGlow.color(i, _c.r, _c.g, _c.b);
        for (let j = 2; j < s.trn; j += 3) {
          const kk = k * 0.45 * (1 - j / TRAIL);
          i = this.cubes.push(T[j * 2], y, T[j * 2 + 1], s.fxspin + j, kk, kk, kk, s.fxspin);
          hsl(h + j * 0.02, 1, 0.5, 0.9);
          this.cubes.color(i, _c.r, _c.g, _c.b);
        }
      } else if (style === 'ribbon') {
        for (let j = 0; j < s.trn - 1; j++) {
          const x0 = T[j * 2], z0 = T[j * 2 + 1], x1 = T[j * 2 + 2], z1 = T[j * 2 + 3];
          const len = Math.hypot(x1 - x0, z1 - z0);
          if (len < 1e-4) continue;
          const f = 1 - j / s.trn, w = 0.09 * f * g * s.fxsize;
          const i = this.segs.push((x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(x0 - x1, z0 - z1), w, w * 0.6, len * 1.05);
          hsl(h + j * 0.045, 1, 0.5, 1.1 * f);
          this.segs.color(i, _c.r, _c.g, _c.b);
        }
        const k = 0.36 * g * s.fxsize;
        const i = this.orbs.push(s.x, y, s.z, cy, k, k, 1, cx);
        hsl(h, 0.7, 0.75, 1.2);
        this.orbs.color(i, _c.r, _c.g, _c.b);
      } else if (style === 'darts') {
        const k = g * s.fxsize;
        let i = this.darts.push(s.x, y, s.z, yaw, 0.04 * k, 0.04 * k, 0.38 * k);
        this.darts.color(i, 1.25, 1.25, 1.25);
        i = this.shell.push(s.x, y, s.z, yaw, 0.1 * k, 0.1 * k, 0.48 * k);
        hsl(h, 1, 0.5, 1);
        this.shell.color(i, _c.r, _c.g, _c.b);
        for (let j = 2; j < Math.min(8, s.trn); j++) {
          const kk = 0.03 * (1 - j / 8);
          i = this.segs.push(T[j * 2], y, T[j * 2 + 1], yaw, kk, kk, 0.25);
          hsl(h, 1, 0.6, 0.9 * (1 - j / 8));
          this.segs.color(i, _c.r, _c.g, _c.b);
        }
      } else if (style === 'star') {
        const wob = Math.sin(clock * 18 + s.fxspin) * 0.06, k = 0.42 * g * s.fxsize;
        let i = this.orbs.push(s.x, y + wob, s.z, cy, k, k, 1, cx);
        hsl(h, 0.9, 0.6, 1.15);
        this.orbs.color(i, _c.r, _c.g, _c.b);
        for (let j = 2; j < Math.min(10, s.trn); j += 2) {
          const kk = 0.22 * (1 - j / 10) * s.fxsize;
          i = this.orbs.push(T[j * 2], y, T[j * 2 + 1], cy, kk, kk, 1, cx);
          hsl(h + 0.05, 1, 0.55, 0.7);
          this.orbs.color(i, _c.r, _c.g, _c.b);
        }
      }
    }
    // the bits of every hit
    for (const b of this.bits) {
      b.life -= dt;
      if (b.life <= 0) continue;
      if (b.vx !== undefined) {
        b.vy -= 9 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        if (b.y < 0.06) {
          b.y = 0.06;
          b.vy *= -0.3;
          b.vx *= 0.6;
          b.vz *= 0.6;
        }
        b.spin += dt * 8;
      }
      const k = b.life / b.max;
      let i, B = null;
      if (b.k === 'cube') {
        const z = b.size * (0.4 + 0.6 * k);
        i = (B = this.cubes).push(b.x, b.y, b.z, b.spin * 1.3, z, z, z, b.spin);
        hsl(b.h, 1, 0.5, 0.9 * k + 0.25);
      } else if (b.k === 'shard') {
        i = (B = this.darts).push(b.x, b.y, b.z, b.spin, b.size * 0.6, b.size * 0.6, b.size * 1.6, b.spin);
        hsl(b.h, 1, 0.55, 1.1 * k);
      } else if (b.k === 'flash') {
        const z = b.size * (1.2 - 0.5 * k);
        i = (B = this.orbs).push(b.x, b.y, b.z, cy, z, z, 1, cx);
        hsl(b.h, 0.5, 0.8, 1.1 * k);
      } else if (b.k === 'ring') {
        const z = b.size * (1.6 - k);
        i = (B = this.rings).push(b.x, b.y, b.z, 0, z, 1, z);
        hsl(b.h, 1, 0.55, 1.1 * k);
      } else if (b.k === 'orb') {
        const z = b.size * k;
        i = (B = this.orbs).push(b.x, b.y, b.z, cy, z, z, 1, cx);
        hsl(b.h, 1, 0.55, 1.1 * k);
      } else if (b.k === 'star') {
        const z = b.size * (0.6 + 0.6 * (1 - k));
        i = (B = this.stars).push(b.x, b.y, b.z, cy, z, z, 1, cx, clock * 2);
        hsl(b.h, 0.8, 0.7, 1.25 * k);
      }
      if (B) B.color(i, _c.r, _c.g, _c.b);
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    for (const b of this.all) {
      b.end();
      b.mesh.visible = b.n > 0;
    }
  }

  // a shot of this style lands on a foe: its own burst, small (a busy fight makes hundreds a second)
  hit(s, x, z) {
    const style = s.fx, h = s.fxh || 0, B = this.bits;
    if (!style || B.length > 520) return;
    const r = Math.random;
    if (style === 'prism') {
      for (let i = 0; i < 8; i++) {
        const a = r() * 6.283, sp = 2 + r() * 5;
        B.push({ k: 'cube', x, y: 1, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 2 + r() * 3, life: 0.45 + r() * 0.3, max: 0.75, size: 0.05 + r() * 0.15, h: h + (r() - 0.5) * 0.25, spin: r() * 10 });
      }
      B.push({ k: 'flash', x, y: 1, z, life: 0.1, max: 0.1, size: 0.55, h, spin: 0 });
    } else if (style === 'ribbon') {
      B.push({ k: 'ring', x, y: 0.12, z, life: 0.3, max: 0.3, size: 0.75, h, spin: 0 });
      for (let i = 0; i < 5; i++) {
        const a = r() * 6.283, sp = 1.5 + r() * 3;
        B.push({ k: 'orb', x, y: 1, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 1 + r() * 2, life: 0.4, max: 0.4, size: 0.18, h: h + r() * 0.3, spin: 0 });
      }
    } else if (style === 'darts') {
      const base = Math.atan2(s.vz, s.vx);
      for (let i = 0; i < 5; i++) {
        const a = base + (r() - 0.5) * 2.2, sp = 3 + r() * 4;
        B.push({ k: 'shard', x, y: 1, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 1 + r() * 2.5, life: 0.45, max: 0.45, size: 0.07 + r() * 0.06, h, spin: r() * 10 });
      }
      B.push({ k: 'flash', x, y: 1, z, life: 0.08, max: 0.08, size: 0.5, h, spin: 0 });
    } else if (style === 'star') {
      B.push({ k: 'star', x, y: 1.1, z, life: 0.28, max: 0.28, size: 1.9, h, spin: 0 });
      for (let i = 0; i < 4; i++) {
        const a = r() * 6.283, sp = 1 + r() * 2.5;
        B.push({ k: 'orb', x, y: 1, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 1 + r() * 1.5, life: 0.5, max: 0.5, size: 0.14, h, spin: 0 });
      }
    }
  }

  clear() {
    this.bits.length = 0;
    for (const b of this.all) {
      b.begin();
      b.end();
      b.mesh.visible = false;
    }
  }
}
