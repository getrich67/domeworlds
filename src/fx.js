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
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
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
      color: new THREE.Color(0xc4ccff).multiplyScalar(3), transparent: true,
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
    const geo = new THREE.RingGeometry(0.82, 1, 56).rotateX(-Math.PI / 2);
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
    s.m.material.color.set(color).multiplyScalar(1.9 * this.gain);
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
