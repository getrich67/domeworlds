// The special stages play by rules found nowhere else (data.js: CS, SH).
//  - The black sun (inside Sol): a black sun at the heart of the arena pulls at everything. Feed
//    it the swarm (lure foes in, or bring them down on its glowing disk), never follow them in,
//    and when it wakes it sends out rings of night that you must Light Step through.
//  - The Photon Storm (inside the dome's sun): photons are born on the plasma floor. Gather them
//    while flares of plasma rake the floor in long lines (they burn foes as well as you).
//  - The Event Horizon (SH) is a journey between the two: feed the black sun until a black hole
//    opens, fall through it into the central sun and gather its photons, then a white hole carries
//    you home to Sol, which wakes.
// The mission asks its rule every frame: update, pull (hero and foes), check, text, progress.
import * as THREE from 'three';
import { ENEMIES, MISSIONS } from './data.js';
import { TAU, clamp, rand, glow, softDot, fmtTime } from './util.js';
import { makeAstral } from './astral.js';
import { makePanic } from './panic.js';
import { makeLab } from './lab.js';
import { LongNight } from './solstice.js';

export function makeSpecial(m) {
  const t = m.def.obj.type;
  if (t === 'cycle') return new LightCycle(m);
  if (t === 'horizon') return new Horizon(m);
  if (t === 'photons') return new PhotonStorm(m);
  // (a star's three trials: astral.js)
  if (t === 'ascent' || t === 'memory' || t === 'bargain') return makeAstral(m);
  // (a panic stage: no weapons, a hunter in the dark, each world its own: panic.js)
  if (t === 'panic') return makePanic(m);
  // (the Weapon Lab: training dummies, every weapon to try: lab.js)
  if (t === 'lab') return makeLab(m);
  // (the Longest Night: midwinter's sun-fires, the dark closing in, the dawn: solstice.js)
  if (t === 'longnight') return new LongNight(m);
  return null;
}

// take a group (and everything in it) off the scene for good
function drop(scene, g) {
  scene.remove(g);
  g.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose(); // (their textures are shared, so they stay)
  });
}

// ------------------------------------------------------------------ the black sun
// o: need (foes to feed), wake (seconds awake), onFed (instead of waking), wakeNow
class Horizon {
  constructor(m, o = {}) {
    this.m = m;
    this.o = { ...m.def.obj, ...o };
    this.R = 2.6; // the event horizon
    this.fed = 0;
    this.waking = false;
    this.wakeT = 0;
    this.waves = [];
    this.waveT = 3;
    this.burnT = 0;
    this.glowK = 0;
    this.build();
    if (this.o.wakeNow) this.wake();
  }

  dispose() {
    const sc = this.m.scene;
    drop(sc, this.g);
    for (const w of this.wavePool) drop(sc, w);
    this.m.noSpawn = false;
    this.m.spawnMul = null;
    this.m.noEvents = false;
  }

  build() {
    const sc = this.m.scene, R = this.R;
    const g = (this.g = new THREE.Group());
    sc.add(g);
    // the black sun: a sphere darker than the night round it
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(R * 0.86, 40, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    this.ball.position.y = R * 0.55;
    g.add(this.ball);
    // its photon ring, the thin bright edge of the horizon, and a soft violet glow behind it
    this.ringMat = new THREE.MeshBasicMaterial({ color: glow(0xf0e0ff, 1.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const edge = new THREE.Mesh(new THREE.TorusGeometry(R * 0.9, 0.06, 8, 96), this.ringMat);
    edge.position.y = R * 0.55;
    g.add(edge);
    this.edge = edge;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0x6a3cd0, 0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(R * 3.4);
    halo.position.y = R * 0.55;
    g.add(halo);
    this.halo = halo;
    // the accretion disk: bands of hot matter spiralling in, violet at the rim, white-gold close in
    this.diskMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uR: { value: R }, uGlow: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform float uR; uniform float uGlow; varying vec2 vP;
        void main(){
          float r = length(vP), a = atan(vP.y, vP.x);
          float k = clamp((r - uR) / (uR * 3.4), 0.0, 1.0);
          // logarithmic spiral arms, turning faster close in; dark gaps between them
          float arms = sin(a * 3.0 + log(r) * 4.5 - uTime * (1.6 + (1.0 - k) * 2.4));
          float band = smoothstep(0.1, 1.0, arms);
          float fine = 0.5 + 0.5 * sin(a * 11.0 - r * 3.0 + uTime * 4.0);
          vec3 hot = vec3(1.0, 0.8, 0.55), mid = vec3(0.9, 0.35, 0.7), cold = vec3(0.4, 0.2, 0.95);
          vec3 c = mix(hot, mix(mid, cold, smoothstep(0.25, 0.8, k)), smoothstep(0.0, 0.3, k));
          float fade = smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.55, 1.0, k)) * (1.0 - k * 0.5);
          gl_FragColor = vec4(c * band * (0.7 + fine * 0.3) * (0.32 + uGlow * 0.45), fade * band * (0.5 + uGlow * 0.3));
        }`,
    });
    const disk = new THREE.Mesh(new THREE.RingGeometry(R * 0.95, R * 4.4, 96, 4), this.diskMat);
    disk.rotation.x = -Math.PI / 2;
    disk.position.y = 0.06;
    g.add(disk);
    // dust drawn in along the spiral, forever
    const N = 260, seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      seed[i * 3] = Math.random();
      seed[i * 3 + 1] = Math.random() * TAU;
      seed[i * 3 + 2] = 0.5 + Math.random();
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    dg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    dg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
    this.dustMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uR: { value: R }, uPx: { value: Math.min(2, devicePixelRatio || 1) } },
      vertexShader: `uniform float uTime; uniform float uR; uniform float uPx; attribute vec3 aSeed; varying float vK;
        void main(){
          float k = fract(aSeed.x - uTime * 0.09 * aSeed.z);       // 1 at the rim, 0 at the horizon
          float r = uR + k * k * uR * 6.5;
          float a = aSeed.y + (1.0 - k) * 9.0 + uTime * 0.25;
          vec3 p = vec3(cos(a) * r, 0.25 + k * 0.8, sin(a) * r);
          vK = k;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.5 + 2.0 * (1.0 - k)) * uPx * (30.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vK;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(mix(vec3(1.0, 0.85, 0.65), vec3(0.6, 0.4, 1.0), vK) * a * (0.4 + (1.0 - vK) * 0.8), 1.0); }`,
    });
    g.add(new THREE.Points(dg, this.dustMat));
    // the waves it sends out when it wakes (a few rings, reused)
    this.waveMat = new THREE.MeshBasicMaterial({ color: glow(0xd8c0ff, 1.8), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.wavePool = [];
    for (let i = 0; i < 4; i++) {
      const w = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 128).rotateX(-Math.PI / 2), this.waveMat.clone());
      w.visible = false;
      w.position.y = 0.12;
      sc.add(w);
      this.wavePool.push(w);
    }
  }

  // how hard it pulls at a distance r (units a second). It never pulls harder than the slowest
  // hero runs, even awake: walking away always works, without a dash.
  strength(r) {
    return (this.waking ? 1.35 : 1) * (0.9 + 2.5 * Math.exp(-(r - this.R) / 5));
  }

  pullPlayer(P, dt) {
    const m = this.m;
    if (P.dead || m.phase !== 'play') return;
    const r = Math.hypot(P.x, P.z);
    if (r < 0.01) return;
    const s = this.strength(r) * 0.8;
    P.x -= (P.x / r) * s * dt;
    P.z -= (P.z / r) * s * dt;
    // the black sphere itself is solid: the hero stands at its edge, where the night burns
    const r2 = Math.hypot(P.x, P.z), rMin = this.R * 0.9;
    if (r2 < rMin) {
      const k = r2 > 0.01 ? rMin / r2 : 1;
      P.x = r2 > 0.01 ? P.x * k : 0;
      P.z = r2 > 0.01 ? P.z * k : rMin;
    }
    // inside the horizon the night burns
    this.burnT -= dt;
    if (r < this.R + 0.3 && this.burnT <= 0) {
      this.burnT = 0.45;
      m.damagePlayer(m.stats.maxHp * 0.1, 'The black sun');
    }
  }

  pullFoe(e, dt) {
    const m = this.m;
    if (e.dead || e.fixed) return;
    const r = Math.hypot(e.x, e.z);
    if (r < 0.01) return;
    const s = this.strength(r) * (ENEMIES[e.type].fly ? 0.7 : 1.15);
    e.x -= (e.x / r) * s * dt;
    e.z -= (e.z / r) * s * dt;
    if (r < this.R && m.phase === 'play') this.swallow(e);
  }

  // a foe brought down on the glowing disk falls in too (so a strong hero, whose fire kills
  // foes before the pull can, still feeds it): every death within the disk counts
  onKill(e) {
    if (e.swallowed || this.waking || this.m.phase !== 'play') return;
    if (Math.hypot(e.x, e.z) < this.R * 4.4) {
      this.fed++;
      this.m.particles.burst(e.x, 0.5, e.z, 0xb48cff, 4, 1, 0.08, 0.5, -1);
    }
  }

  // a foe crosses the horizon: gone, and its light comes back to the hero
  swallow(e) {
    const m = this.m;
    e.swallowed = true;
    m.kill(e, false);
    if (!this.waking) this.fed++;
    m.gainXp(ENEMIES[e.type].xp * 0.8);
    m.particles.burst(e.x, 0.6, e.z, 0xc8a8ff, 6, 1.5, 0.1, 0.5, 1.5);
    this.glowK = Math.min(1, this.glowK + 0.15);
    if (this.fed % 10 === 0 && !this.waking) m.rings.spawn(0, 0, this.R * 2.2, 0xb48cff, 0.4);
  }

  update(dt) {
    const m = this.m, P = m.player, t = m.clock;
    this.diskMat.uniforms.uTime.value = t;
    this.dustMat.uniforms.uTime.value = t;
    this.glowK = Math.max(0, this.glowK - dt * 0.8);
    const charge = this.waking && this.waveT < 0.9 ? 1 - this.waveT / 0.9 : 0;
    this.diskMat.uniforms.uGlow.value = this.glowK + charge + (this.waking ? 0.4 : 0);
    this.edge.scale.setScalar(1 + charge * 0.15 + Math.sin(t * 3) * 0.02);
    this.halo.material.opacity = 0.45 + this.glowK * 0.3 + charge * 0.5;
    // gems that slide into the horizon come straight back to the hero
    for (const p of m.pickups) {
      if (!p.done && p.kind !== 'chest' && Math.hypot(p.x, p.z) < this.R + 0.6) {
        p.done = true;
        m.collect(p);
      }
    }
    if (!this.waking || m.phase !== 'play') {
      for (const w of this.waves) w.mesh.visible = false;
      return;
    }
    // awake: a ring of night every few seconds; Light Step through it as it passes
    this.wakeT += dt;
    this.waveT -= dt;
    if (this.waveT <= 0) {
      // a few seconds apart, so each one can be seen coming
      this.waveT = Math.max(4.0, 4.8 - this.wakeT * 0.03);
      const mesh = this.wavePool.find((w) => !w.visible) || this.wavePool[0];
      mesh.visible = true;
      this.waves = this.waves.filter((w) => w.mesh !== mesh);
      this.waves.push({ mesh, r: this.R, hit: false });
      m.shake = Math.max(m.shake, 0.35);
      m.app.sfx.play('boom');
    }
    const rp = Math.hypot(P.x, P.z);
    for (const w of this.waves) {
      w.r += dt * 9;
      w.mesh.scale.setScalar(w.r);
      w.mesh.material.opacity = 0.85 * (1 - clamp((w.r - 30) / 10, 0, 1));
      if (!w.hit && Math.abs(rp - w.r) < 0.75 && (P.y || 0) < 0.35 && !(m.dashT > 0)) {
        w.hit = true;
        m.damagePlayer(16 * m.diff.dmg, 'A ring of night');
      }
      if (w.r > 42) w.mesh.visible = false;
    }
    this.waves = this.waves.filter((w) => w.mesh.visible);
    if (this.wakeT >= this.o.wake) m.win();
  }

  check() {
    const m = this.m;
    if (!this.waking && !this.fedDone && this.fed >= this.o.need && m.phase === 'play') {
      if (this.o.onFed) {
        this.fedDone = true;
        this.o.onFed();
      } else this.wake();
    }
  }

  wake() {
    const m = this.m;
    this.waking = true;
    this.waveT = 2.5;
    // the swarm keeps coming, lighter, while its rings of night sweep the arena (it used to stop
    // dead: an empty arena read as a broken stage); no random events, so the rings stay readable
    m.spawnMul = 0.55;
    m.noEvents = true;
    m.app.ui.banner('THE BLACK SUN WAKES', 'Light Step through its rings of night · hold on for ' + this.o.wake + ' seconds', 2.6, true);
    m.app.sfx.play('boss');
    m.app.flash(0.4);
    m.rings.spawn(0, 0, 9, 0xb48cff, 0.8);
  }

  text() {
    if (this.waking) return `THE BLACK SUN WAKES · HOLD ON ${fmtTime(Math.max(0, this.o.wake - this.wakeT))} · STEP THROUGH THE RINGS`;
    return `FEED THE BLACK SUN  ${this.fed}/${this.o.need}`;
  }

  progress() {
    if (this.waking) return { label: `Fed it ${this.o.need} foes · held on ${fmtTime(this.wakeT)} of ${fmtTime(this.o.wake)}`, v: 0.75 + 0.25 * clamp(this.wakeT / this.o.wake, 0, 1) };
    return { label: `Fed the black sun ${this.fed} of ${this.o.need} foes`, v: 0.75 * clamp(this.fed / this.o.need, 0, 1) };
  }

  // a revived hero rises well clear of the horizon
  onRevive() {
    const P = this.m.player, r = Math.hypot(P.x, P.z);
    if (r < 10) {
      const k = r > 0.01 ? 12 / r : 1;
      P.x = r > 0.01 ? P.x * k : 0;
      P.z = r > 0.01 ? P.z * k : 12;
    }
  }
}

// ------------------------------------------------------------------ the Photon Storm
// o: need (photons), onDone (instead of winning)
class PhotonStorm {
  constructor(m, o = {}) {
    this.m = m;
    this.o = { ...m.def.obj, ...o };
    this.got = 0;
    this.photons = [];
    this.spawnT = 0.5;
    this.flareT = 7;
    this.flares = [];
    this.build();
  }

  build() {
    const sc = this.m.scene;
    // a photon: a white-hot core in a gold halo, a thin pillar of light so it is seen from afar
    this.coreMat = new THREE.MeshBasicMaterial({ color: glow(0xffffff, 2.6) });
    this.pillarMat = new THREE.MeshBasicMaterial({ color: glow(0xfff0c0, 1.3), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    this.pool = [];
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), this.coreMat);
      core.position.y = 1.1;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0xffd27a, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.setScalar(2.4);
      halo.position.y = 1.1;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 6, 40), new THREE.MeshBasicMaterial({ color: glow(0x9ff6ff, 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      ring.position.y = 1.1;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 7, 8, 1, true).translate(0, 3.5, 0), this.pillarMat);
      g.add(core, halo, ring, pillar);
      g.visible = false;
      sc.add(g);
      this.pool.push({ g, core, halo, ring });
    }
    // a golden arrow at the hero's feet, pointing to the nearest photon
    const ag = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.55), new THREE.Vector2(0.32, 0), new THREE.Vector2(0.12, 0.06), new THREE.Vector2(0, -0.05), new THREE.Vector2(-0.12, 0.06), new THREE.Vector2(-0.32, 0)]));
    ag.rotateX(Math.PI / 2); // (its tip, +y in the shape, now points along +z)
    this.arrow = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: glow(0xffe8a0, 2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.arrow.visible = false;
    sc.add(this.arrow);
    // the burn a flare leaves: a strip of white-gold plasma that fades
    this.flareMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uK: { value: 1 }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uK; uniform float uTime; varying vec2 vUv;
        void main(){ float x = abs(vUv.x - 0.5) * 2.0; float core = 1.0 - smoothstep(0.0, 1.0, x);
          float flick = 0.75 + 0.25 * sin(vUv.y * 60.0 - uTime * 30.0);
          vec3 c = mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.95, 0.8), core * core);
          gl_FragColor = vec4(c * flick * 1.6, core * uK); }`,
    });
  }

  dispose() {
    const sc = this.m.scene;
    for (const s of this.pool) drop(sc, s.g);
    drop(sc, this.arrow);
    for (const F of this.flares) if (F.mesh) drop(sc, F.mesh);
  }

  spawnPhoton() {
    const m = this.m, P = m.player, slot = this.pool.find((s) => !s.g.visible);
    if (!slot) return;
    // born within reach: near enough to be seen, never right under the hero
    for (let tries = 0; tries < 30; tries++) {
      const a = rand(0, TAU), d = rand(this.o.near ?? 7, this.o.far ?? 15), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
      if (Math.hypot(x, z) > 32) continue;
      slot.g.visible = true;
      slot.g.position.set(x, 0, z);
      this.photons.push({ s: slot, x, z, t: 0, life: this.o.life ?? 15, vx: rand(-0.6, 0.6), vz: rand(-0.6, 0.6) }); // (a far sun's photons are fewer, further, and fade sooner)
      return;
    }
  }

  // a flare: a long line across the floor, lit up as a warning, then it erupts
  startFlare() {
    const m = this.m, P = m.player;
    const ang = rand(0, TAU), off = rand(-2.5, 2.5), len = 64, w = 3.4;
    const dx = Math.sin(ang), dz = Math.cos(ang);
    // the line passes near the hero (off to one side), across the whole floor
    const cx = P.x - dz * off, cz = P.z + dx * off;
    const sx = cx - dx * len / 2, sz = cz - dz * len / 2;
    m.warn.lane(sx, sz, ang, len, w, 1.25, { fillT: 1.2 });
    this.flares.push({ sx, sz, dx, dz, len, w, t: 0, fired: false });
  }

  eruptFlare(F) {
    const m = this.m, P = m.player;
    // the hero: the side distance from the line
    const px = P.x - F.sx, pz = P.z - F.sz, along = px * F.dx + pz * F.dz, side = Math.abs(px * F.dz - pz * F.dx);
    if (along > 0 && along < F.len && side < F.w / 2 && !(m.dashT > 0)) m.damagePlayer(22 * m.diff.dmg, 'A plasma flare');
    // and every foe on it burns
    for (const e of m.enemies) {
      if (e.dead) continue;
      const ex = e.x - F.sx, ez = e.z - F.sz, a = ex * F.dx + ez * F.dz, sd = Math.abs(ex * F.dz - ez * F.dx);
      if (a > 0 && a < F.len && sd < F.w / 2 + e.r) {
        // burnt, and thrown off the line to one side
        const sgn = ex * F.dz - ez * F.dx > 0 ? 1 : -1;
        m.src = 'other';
        m.hit(e, 140, F.dz * sgn * 6, -F.dx * sgn * 6);
      }
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(F.w, F.len).rotateX(-Math.PI / 2), this.flareMat.clone());
    mesh.position.set(F.sx + F.dx * F.len / 2, 0.15, F.sz + F.dz * F.len / 2);
    mesh.rotation.y = Math.atan2(F.dx, F.dz);
    m.scene.add(mesh);
    F.mesh = mesh;
    for (let i = 0; i < 18; i++) {
      const k = (i + Math.random()) / 18;
      m.particles.burst(F.sx + F.dx * F.len * k, 0.4, F.sz + F.dz * F.len * k, i % 2 ? 0xffb040 : 0xfff0c0, 3, 3, 0.14, 0.6, 5);
    }
    m.shake = Math.max(m.shake, 0.3);
    m.app.sfx.play('boom');
  }

  update(dt) {
    const m = this.m, P = m.player;
    if (m.phase === 'play') {
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.photons.length < 5 && !this.finished) {
        this.spawnT = 1.5;
        this.spawnPhoton();
      }
      this.flareT -= dt;
      if (this.flareT <= 0) {
        this.flareT = Math.max(3.2, 6.5 - m.t / 45) + rand(-0.4, 0.4);
        this.startFlare();
        if (m.t > 70 && Math.random() < 0.45) this.startFlare(); // later on they come in pairs
      }
    }
    for (const F of this.flares) {
      F.t += dt;
      if (!F.fired && F.t >= 1.25) {
        F.fired = true;
        if (m.phase === 'play') this.eruptFlare(F);
      }
      if (F.mesh) {
        const k = 1 - clamp((F.t - 1.25) / 0.7, 0, 1);
        F.mesh.material.uniforms.uK.value = k;
        F.mesh.material.uniforms.uTime.value = m.clock;
        if (k <= 0) {
          m.scene.remove(F.mesh);
          F.mesh.geometry.dispose();
          F.mesh.material.dispose();
          F.mesh = null;
          F.done = true;
        }
      } else if (F.fired) F.done = true;
    }
    this.flares = this.flares.filter((F) => !F.done);
    // the photons drift, turn and glow; touch one to gather it
    for (const p of this.photons) {
      p.t += dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      const s = p.s, k = p.life - p.t < 2 ? (p.life - p.t) / 2 : Math.min(1, p.t * 3);
      s.g.position.set(p.x, Math.sin(m.clock * 2 + p.x) * 0.15, p.z);
      s.g.scale.setScalar(Math.max(0.01, k));
      s.ring.rotation.set(m.clock * 1.7, m.clock * 1.1, 0);
      if (m.phase === 'play' && !P.dead && Math.hypot(P.x - p.x, P.z - p.z) < 1.5) {
        p.done = true;
        this.got++;
        m.particles.burst(p.x, 1.1, p.z, 0xfff0c0, 22, 6, 0.12, 0.6, 3);
        m.rings.spawn(p.x, p.z, 2.6, 0xffd27a, 0.4);
        m.app.sfx.play('crystal');
        m.ult = Math.min(1, m.ult + 0.04);
      } else if (p.t >= p.life) p.done = true;
      if (p.done) s.g.visible = false;
    }
    this.photons = this.photons.filter((p) => !p.done);
    // the arrow: round the hero, toward the nearest photon (hidden once it is in easy reach)
    let best = null, bd = Infinity;
    for (const p of this.photons) {
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    this.arrow.visible = !!best && bd > 4 && m.phase === 'play' && !P.dead && !this.finished;
    if (this.arrow.visible) {
      const ang = Math.atan2(best.x - P.x, best.z - P.z);
      this.arrow.position.set(P.x + Math.sin(ang) * 2.4, 0.12, P.z + Math.cos(ang) * 2.4);
      // the shape points along +z after its turn; face it the photon's way, a gentle pulse
      this.arrow.rotation.y = ang;
      this.arrow.scale.setScalar(1 + Math.sin(m.clock * 6) * 0.1);
    }
  }

  // the balance bot: run to the nearest photon, unless foes or a flare's lane are close (then the
  // usual steering, which dodges both)
  botSteer(mv) {
    const m = this.m, P = m.player;
    let best = null, bd = Infinity;
    for (const p of this.photons) {
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (!best || this.flares.some((F) => !F.fired) || m.query(P.x, P.z, 2.6).length) return false;
    mv.x = (best.x - P.x) / (bd || 1);
    mv.z = (best.z - P.z) / (bd || 1);
    return true;
  }

  check() {
    if (this.finished || this.got < this.o.need || this.m.phase !== 'play') return;
    if (this.o.onDone) {
      this.finished = true;
      this.o.onDone();
    } else this.m.win();
  }

  text() {
    return `GATHER PHOTONS  ${this.got}/${this.o.need}` + (this.o.onDone ? '' : '   ' + this.m.parText());
  }

  progress() {
    return { label: `Gathered ${this.got} of ${this.o.need} photons`, v: clamp(this.got / this.o.need, 0, 1) };
  }
}

// ------------------------------------------------------------------ portals between the suns
// A black hole (dark heart, violet rim, matter spiralling in) or a white hole (light pouring out
// of a gold-white heart): a disk on the ground, a column of light over it so it is seen from afar.
class Portal {
  constructor(m, kind, x, z) {
    this.m = m;
    this.kind = kind;
    this.x = x;
    this.z = z;
    const white = kind === 'white';
    const g = (this.g = new THREE.Group());
    g.position.set(x, 0, z);
    m.scene.add(g);
    const look = white
      ? 'vec3 c = vec3(1.0, 0.93, 0.75) * (smoothstep(0.5, 0.0, r) * 1.4 + arms * 0.7 + rim); float al = clamp(smoothstep(1.0, 0.6, r) * (0.5 + arms * 0.5) + rim, 0.0, 1.0);'
      : 'float hole = smoothstep(0.42, 0.34, r); vec3 c = mix(vec3(0.55, 0.3, 1.0) * (arms * 1.2 + rim * 2.0), vec3(0.0), hole); float al = clamp(hole + (arms * 0.7 + rim) * smoothstep(1.0, 0.5, r), 0.0, 1.0);';
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: white ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uTime: { value: 0 }, uK: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform float uK; varying vec2 vP;
        void main(){
          float r = length(vP) / 2.6, a = atan(vP.y, vP.x);
          float sw = sin(a * 4.0 + log(max(r, 0.02)) * 6.0 ${white ? '+' : '-'} uTime * 3.0);
          float arms = smoothstep(0.0, 1.0, sw) * (1.0 - r);
          float rim = exp(-pow((r - 0.42) * 9.0, 2.0));
          ${look}
          gl_FragColor = vec4(c, al * uK);
        }`,
    });
    const disk = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64).rotateX(-Math.PI / 2), this.mat);
    disk.position.y = 0.1;
    g.add(disk);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 16, 24, 1, true).translate(0, 8, 0), new THREE.MeshBasicMaterial({
      color: white ? glow(0xfff0c8, 1.2) : glow(0x9a6aff, 1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    g.add(this.beam);
    this.t = 0;
  }

  update(dt) {
    const m = this.m, k = Math.min(1, (this.t += dt) / 0.8), white = this.kind === 'white';
    this.mat.uniforms.uTime.value = m.clock;
    this.mat.uniforms.uK.value = k;
    this.beam.material.opacity = k * (0.18 + Math.sin(m.clock * 3) * 0.05);
    this.g.scale.setScalar(0.4 + k * 0.6);
    // dust drawn in (black) or poured out (white)
    if (Math.random() < 0.5) {
      const a = rand(0, TAU), r = white ? 0.4 : 3.2;
      m.particles.burst(this.x + Math.cos(a) * r, 0.4, this.z + Math.sin(a) * r, white ? 0xfff0c8 : 0xb48cff, 1, white ? 2 : 0.5, 0.1, 0.6, white ? 2 : 0.3);
    }
  }

  dispose() {
    drop(this.m.scene, this.g);
  }
}

// ------------------------------------------------------------------ the Event Horizon: Sol, the sun, Sol
class LightCycle {
  constructor(m) {
    this.m = m;
    this.o = m.def.obj;
    this.step = 0; // 0 feeding Sol · 1 the black hole is open · 2 in the sun · 3 the white hole is open · 4 Sol awake
    this.act = new Horizon(m, { need: this.o.feed, onFed: () => this.openPortal('black') });
    this.portal = null;
    // the arrow at the hero's feet, toward an open portal
    const ag = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.6), new THREE.Vector2(0.36, 0), new THREE.Vector2(0.13, 0.07), new THREE.Vector2(0, -0.05), new THREE.Vector2(-0.13, 0.07), new THREE.Vector2(-0.36, 0)]));
    ag.rotateX(Math.PI / 2);
    this.arrow = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: glow(0xd8c0ff, 2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.arrow.visible = false;
    m.scene.add(this.arrow);
  }

  get R() {
    return this.act && this.act.R;
  }

  openPortal(kind) {
    const m = this.m, P = m.player;
    this.step++;
    // a little way off from the hero, well inside the arena (and clear of Sol's horizon)
    let x = 0, z = 0;
    for (let tries = 0; tries < 40; tries++) {
      const a = rand(0, TAU), d = rand(10, 14);
      x = P.x + Math.cos(a) * d;
      z = P.z + Math.sin(a) * d;
      if (Math.hypot(x, z) < 30 && Math.hypot(x, z) > 8) break;
    }
    this.portal = new Portal(m, kind, x, z);
    const black = kind === 'black';
    this.arrow.material.color.copy(black ? glow(0xd8c0ff, 2) : glow(0xfff0c8, 2));
    m.app.ui.banner(black ? 'A BLACK HOLE OPENS' : 'A WHITE HOLE OPENS', black ? 'Step into it: it falls into the central sun' : 'Step into it: it carries you home to Sol', 2.6, true);
    m.app.sfx.play('portal');
    m.rings.spawn(x, z, 6, black ? 0xb48cff : 0xfff0c8, 0.6);
  }

  // through the portal: into the other realm, and the next act
  enter() {
    const m = this.m, P = m.player, black = this.portal.kind === 'black';
    this.portal.dispose();
    this.portal = null;
    this.act.dispose();
    m.app.ui.warp();
    m.app.flash(0.9);
    m.app.sfx.play('warp');
    P.invuln = Math.max(P.invuln, 2.2);
    m.shiftRealm(black ? 'plasma' : 'blacksun');
    if (black) {
      // inside the central sun: its own swarm, its photons, its flares; the hero burns gold
      P.x = 0;
      P.z = 0;
      m.wavesOverride = MISSIONS.CS.waves;
      m.setForm('solar');
      this.step = 2;
      this.act = new PhotonStorm(m, { need: this.o.photons, onDone: () => this.openPortal('white') });
      m.app.ui.banner('INSIDE THE CENTRAL SUN', `Gather ${this.o.photons} photons · a white hole will carry you home`, 2.8, true);
    } else {
      // home in Sol: it wakes at once
      P.x = 0;
      P.z = 16;
      m.wavesOverride = null;
      m.setForm('eclipse');
      this.step = 4;
      this.act = new Horizon(m, { wake: this.o.wake, wakeNow: true });
    }
  }

  pullPlayer(P, dt) {
    if (this.act.pullPlayer) this.act.pullPlayer(P, dt);
  }

  pullFoe(e, dt) {
    if (this.act.pullFoe) this.act.pullFoe(e, dt);
  }

  onKill(e) {
    if (this.act.onKill) this.act.onKill(e);
  }

  onRevive() {
    if (this.act.onRevive) this.act.onRevive();
  }

  update(dt) {
    const m = this.m, P = m.player;
    this.act.update(dt);
    const T = this.portal;
    if (T) {
      T.update(dt);
      const d = Math.hypot(P.x - T.x, P.z - T.z);
      if (d < 1.9 && m.phase === 'play' && !P.dead) this.enter();
      else {
        this.arrow.visible = d > 4 && m.phase === 'play' && !P.dead;
        if (this.arrow.visible) {
          const ang = Math.atan2(T.x - P.x, T.z - P.z);
          this.arrow.position.set(P.x + Math.sin(ang) * 2.4, 0.12, P.z + Math.cos(ang) * 2.4);
          this.arrow.rotation.y = ang;
          this.arrow.scale.setScalar(1.1 + Math.sin(m.clock * 6) * 0.12);
        }
      }
    } else this.arrow.visible = false;
  }

  check() {
    this.act.check();
  }

  text() {
    if (this.step === 1) return 'STEP INTO THE BLACK HOLE';
    if (this.step === 3) return 'STEP INTO THE WHITE HOLE';
    return this.act.text();
  }

  progress() {
    const a = this.act.progress();
    const base = [0, 0.33, 0.33, 0.66, 0.66][this.step], span = this.step % 2 === 0 ? 0.33 : 0;
    const label = ['In Sol: ', 'At the black hole · ', 'In the central sun: ', 'At the white hole · ', 'Home in Sol: '][this.step] + a.label;
    const k = this.step === 4 ? (a.v - 0.75) / 0.25 : this.step === 0 ? a.v / 0.75 : a.v;
    return { label, v: Math.min(1, base + span * clamp(k, 0, 1)) };
  }
}
