// The Asteroid Run: a short flight between the worlds, launched from the Star chart on the
// light-ship's bridge. Your ship (in its own look) flies on its own, faster and faster; you steer it
// through an asteroid field and twenty-four rings of light. Each ring passed pays crystals and a
// burst of speed; a rock costs one of three shields and slows you. Reach the end for a time (your
// best is kept), crystals for the rings, and rubies the first time you finish.
// It uses the map's place for views inside things (like the bridge): its own scene and camera, drawn
// instead of the map. Steer by dragging anywhere (the ship follows the finger), or with WASD / arrows.
import * as THREE from 'three';
import { TAU, clamp, damp, glow, softDot, rand } from './util.js';
import { makeLightShip } from './ships.js';
import { shipLook } from './shiplook.js';

const LEN = 1500; // the course, in units
const RINGS = 24;
const ROCKS = 150;
const SHIELDS = 3;
const W = 9, H = 5.5; // how far the ship may stray from the middle of the course (x, y)
const RING_R = 2.4;
const CRY_RING = 6, CRY_FINISH = 40, RUBY_FIRST = 15;
const $ = (id) => document.getElementById(id);

export class FlightRun {
  constructor(ow) {
    this.ow = ow;
    this.app = ow.app;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02040c);
    this.scene.fog = new THREE.Fog(0x02040c, 60, 170);
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.1, 400);
    this.pointers = new Map();
    this.build();
    this.reset();
  }

  build() {
    const sc = this.scene, mobile = this.app.isMobile;
    sc.add(new THREE.HemisphereLight(0xcfe2ff, 0x10141f, 1.1));
    const key = new THREE.DirectionalLight(0xfff0d8, 1.5);
    key.position.set(4, 8, 6);
    sc.add(key);
    // the stars, far off all round, carried along with the ship
    const N = mobile ? 900 : 1600, sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const d = new THREE.Vector3().randomDirection().multiplyScalar(160 + Math.random() * 60);
      sp.set([d.x, d.y, d.z], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdbe8ff, size: 0.7, sizeAttenuation: true, fog: false, depthWrite: false }));
    sc.add(this.stars);
    // a far glow: the dome, ahead at the end of the run
    this.goal = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0x6fd8ff, 0.32), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.goal.scale.setScalar(26);
    sc.add(this.goal);
    // speed streaks: short lines rushing past
    const S = 120, lp = new Float32Array(S * 6);
    this.streakSeed = Array.from({ length: S }, () => [rand(-14, 14), rand(-9, 9), rand(0, 120)]);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage));
    this.streaks = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, fog: false }));
    this.streaks.frustumCulled = false;
    sc.add(this.streaks);
    // the rocks: one shape, many of them (instanced), each its own size, turn and shade
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    this.rockMesh = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0xc8b8a4, emissive: 0x2a2018, roughness: 0.85, metalness: 0.1, flatShading: true }), ROCKS);
    this.rockMesh.frustumCulled = false;
    sc.add(this.rockMesh);
    // the rings of light
    this.ringMat = new THREE.MeshBasicMaterial({ color: glow(0xffd27a, 2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    this.ringDone = new THREE.MeshBasicMaterial({ color: glow(0x7dffb2, 1.6), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    this.ringMiss = new THREE.MeshBasicMaterial({ color: 0x55607a, transparent: true, opacity: 0.25, depthWrite: false });
    const ringGeo = new THREE.TorusGeometry(RING_R, 0.12, 8, 48);
    this.rings = Array.from({ length: RINGS }, () => {
      const m = new THREE.Mesh(ringGeo, this.ringMat);
      sc.add(m);
      return m;
    });
    // your ship, in its own look
    const L = makeLightShip(shipLook(this.app.save));
    L.ship.scale.setScalar(1.4);
    sc.add(L.ship);
    this.ship = L.ship;
    this.shipBody = L.body;
    this.engine = L.engine;
    this.shieldFx = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), new THREE.MeshBasicMaterial({ color: glow(0x9fe8ff, 1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.ship.add(this.shieldFx);
  }

  // a new course: rocks scattered through the tube, rings set along it, weaving side to side
  reset() {
    this.t = 0;
    this.z = 0; // how far along (the ship flies toward −z)
    this.speed = 0;
    this.base = 24;
    this.x = 0;
    this.y = 0;
    this.tx = 0;
    this.ty = 0;
    this.shields = SHIELDS;
    this.hitT = 0;
    this.boostT = 0;
    this.got = 0;
    this.passed = 0;
    this.state = 'count';
    this.countT = 3;
    this.rocks = Array.from({ length: ROCKS }, (_, i) => {
      const z = -(40 + (i / ROCKS) * (LEN - 60) + rand(-6, 6));
      return { x: rand(-W - 2, W + 2), y: rand(-H - 1, H + 1), z, r: rand(0.7, 1.9), rx: rand(0, TAU), ry: rand(0, TAU), sp: rand(-1, 1), hit: false };
    });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    this.rocks.forEach((R, i) => {
      q.setFromEuler(e.set(R.rx, R.ry, 0));
      m.compose(p.set(R.x, R.y, R.z), q, s.setScalar(R.r));
      this.rockMesh.setMatrixAt(i, m);
      this.rockMesh.setColorAt(i, c.setHSL(0.07 + Math.random() * 0.05, 0.3, 0.5 + Math.random() * 0.2));
    });
    this.rockMesh.instanceMatrix.needsUpdate = true;
    if (this.rockMesh.instanceColor) this.rockMesh.instanceColor.needsUpdate = true;
    // the rings: along a gentle weave, never inside a rock
    this.ringData = this.rings.map((M, i) => {
      const z = -(60 + (i / (RINGS - 1)) * (LEN - 120));
      const x = Math.sin(i * 1.3) * (W - 3) * (0.4 + 0.6 * Math.random()), y = Math.cos(i * 0.9) * (H - 2) * Math.random();
      for (const R of this.rocks) if (Math.abs(R.z - z) < 5 && Math.hypot(R.x - x, R.y - y) < R.r + RING_R + 0.6) R.y = R.y > y ? H + 3 : -H - 3; // (moved out of the way)
      M.position.set(x, y, z);
      M.material = this.ringMat;
      return { x, y, z, state: 0 };
    });
    // (the rocks moved off rings, drawn again)
    this.rocks.forEach((R, i) => {
      q.setFromEuler(e.set(R.rx, R.ry, 0));
      m.compose(p.set(R.x, R.y, R.z), q, s.setScalar(R.r));
      this.rockMesh.setMatrixAt(i, m);
    });
    this.rockMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the HUD (DOM, over the canvas)
  hud(on) {
    let el = $('flightHud');
    if (!on) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'flightHud';
      el.innerHTML = `<div class="fh-top"><span id="fhTime">0.0 s</span><span id="fhRings">◎ 0/${RINGS}</span><span id="fhShield"></span></div>
        <div class="fh-bar"><i id="fhProg"></i></div><div class="fh-big" id="fhBig"></div><div class="fh-end hidden" id="fhEnd"></div>`;
      document.body.appendChild(el);
    }
  }

  enter() {
    this.reset();
    this.hud(true);
    this.app.ui.hideWorldTitle();
    this.app.ui.closeSheet();
    this.app.ui.hint(this.app.isMobile ? 'Drag anywhere to steer · fly through the rings · miss the rocks' : 'Drag, WASD or the arrows to steer · fly through the rings · miss the rocks', 'Drag to steer');
    this.app.sfx.play('portal');
  }

  leave() {
    this.hud(false);
  }

  // ---------------------------------------------------------------- steering: the ship follows a drag
  down(e) {
    if (e.isPrimary) this.pointers.clear();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: this.tx, sy: this.ty });
  }
  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p || this.state !== 'fly') return;
    const k = 2 * W / Math.min(innerWidth, 700) * 1.3;
    this.tx = clamp(p.sx + (e.clientX - p.x) * k, -W, W);
    this.ty = clamp(p.sy - (e.clientY - p.y) * k, -H, H);
  }
  up(e) {
    this.pointers.delete(e.pointerId);
  }
  wheel() { /* (no zoom in a flight) */ }

  resize(w, h) {
    this.camera.aspect = w / h;
    // upright on a phone the view widens, so the course still fits across
    this.camera.fov = w < h ? 92 : 70;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const keys = this.app.input && this.app.input.keys;
    if (this.state === 'count') {
      this.countT -= dt;
      const n = Math.ceil(this.countT);
      if ($('fhBig')) $('fhBig').textContent = n > 0 ? String(n) : 'GO!';
      if (this.countT <= -0.4) {
        this.state = 'fly';
        if ($('fhBig')) $('fhBig').textContent = '';
        this.app.sfx.play('warp');
      }
    }
    if (this.state === 'fly') {
      // keys steer too
      if (keys && keys.size) {
        const kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        const ky = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        this.tx = clamp(this.tx + kx * 14 * dt, -W, W);
        this.ty = clamp(this.ty + ky * 10 * dt, -H, H);
      }
      this.flyT = (this.flyT || 0) + dt;
      this.base = Math.min(40, 24 + this.flyT * 0.35);
      const want = this.base * (this.hitT > 0 ? 0.55 : 1) * (this.boostT > 0 ? 1.35 : 1);
      this.speed = damp(this.speed, want, 3, dt);
      this.z -= this.speed * dt;
      this.hitT -= dt;
      this.boostT -= dt;
      this.collide();
      if (-this.z >= LEN) this.finish(true);
    } else if (this.state === 'count') this.speed = damp(this.speed, 6, 2, dt), (this.z -= this.speed * dt);
    // the ship eases toward where it is steered, banking into the turn
    const px = this.x, py = this.y;
    this.x = damp(this.x, this.tx, 7, dt);
    this.y = damp(this.y, this.ty, 7, dt);
    this.ship.position.set(this.x, this.y, this.z);
    this.ship.rotation.set(0, Math.PI, 0);
    this.shipBody.rotation.z = clamp(-(this.x - px) / Math.max(dt, 1e-3) * 0.05, -0.7, 0.7);
    this.shipBody.rotation.x = clamp((this.y - py) / Math.max(dt, 1e-3) * 0.04, -0.4, 0.4);
    if (this.engine) this.engine.scale.set(1, 1, 1.5 + (this.speed / 40) * 1.2 + (this.boostT > 0 ? 0.8 : 0));
    // a flash of the shield where a rock hit
    this.shieldFx.material.opacity = Math.max(0, this.hitT) * 0.28;
    // the camera rides behind and a little above
    const cam = this.camera;
    cam.position.set(this.x * 0.6, this.y * 0.6 + 2.2, this.z + 7.5);
    cam.lookAt(this.x * 0.85, this.y * 0.85 + 0.6, this.z - 12);
    this.stars.position.set(0, 0, this.z);
    this.goal.position.set(0, 2, -LEN - 60);
    // streaks rush past, longer the faster you go
    const lp = this.streaks.geometry.attributes.position.array, len = 0.6 + this.speed * 0.06;
    this.streakSeed.forEach(([sx, sy, sz], i) => {
      // (fixed in space, they come at you and wrap round: the distance ahead shrinks as you fly)
      const z = this.z - (((sz + this.z) % 120) + 120) % 120 + 8;
      lp.set([sx, sy, z, sx, sy, z - len], i * 6);
    });
    this.streaks.geometry.attributes.position.needsUpdate = true;
    this.streaks.material.opacity = clamp(this.speed / 60, 0.08, 0.5);
    // the rings turn; the rocks tumble (only those near enough to matter)
    for (const M of this.rings) M.rotation.z += dt * 0.6;
    this.tumble(dt);
    // the HUD
    if ($('fhTime')) {
      $('fhTime').textContent = (this.flyT || 0).toFixed(1) + ' s';
      $('fhRings').textContent = `◎ ${this.got}/${RINGS}`;
      $('fhShield').textContent = '◆'.repeat(Math.max(0, this.shields)) + '◇'.repeat(SHIELDS - Math.max(0, this.shields));
      $('fhProg').style.width = clamp((-this.z / LEN) * 100, 0, 100) + '%';
    }
  }

  tumble(dt) {
    const m = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), e = this._e || (this._e = new THREE.Euler());
    const s = this._s || (this._s = new THREE.Vector3()), p = this._p || (this._p = new THREE.Vector3());
    let any = false;
    this.rocks.forEach((R, i) => {
      if (R.z > this.z + 10 || R.z < this.z - 120) return;
      R.rx += R.sp * dt;
      R.ry += R.sp * 0.7 * dt;
      q.setFromEuler(e.set(R.rx, R.ry, 0));
      m.compose(p.set(R.x, R.y, R.z), q, s.setScalar(R.hit ? 0.0001 : R.r));
      this.rockMesh.setMatrixAt(i, m);
      any = true;
    });
    if (any) this.rockMesh.instanceMatrix.needsUpdate = true;
  }

  collide() {
    const sx = this.x, sy = this.y, sz = this.z;
    // rocks: a hit costs a shield and slows you (and the rock breaks)
    for (const R of this.rocks) {
      if (R.hit || Math.abs(R.z - sz) > R.r + 1) continue;
      if (Math.hypot(R.x - sx, R.y - sy, R.z - sz) < R.r + 0.55 && this.hitT <= 0) {
        R.hit = true;
        this.shields--;
        this.hitT = 1;
        this.app.sfx.play('hurt');
        if (this.app.vibrate) this.app.vibrate(40);
        if (this.shields <= 0) return this.finish(false);
      }
    }
    // rings: the moment the ship crosses one, through it or past it
    this.ringData.forEach((G, i) => {
      if (G.state || sz > G.z) return;
      const through = Math.hypot(G.x - sx, G.y - sy) < RING_R - 0.2;
      G.state = through ? 1 : -1;
      this.rings[i].material = through ? this.ringDone : this.ringMiss;
      if (through) {
        this.got++;
        this.boostT = 1.2;
        this.app.sfx.play('pickup');
      }
    });
  }

  finish(done) {
    if (this.state === 'end') return;
    this.state = 'end';
    const S = this.app.save, time = +(this.flyT || 0).toFixed(1);
    const F = (S.flight = S.flight || { best: 0, runs: 0, done: false });
    F.runs = (F.runs || 0) + 1;
    let cry = this.got * CRY_RING, ruby = 0, best = false;
    if (done) {
      cry += CRY_FINISH;
      if (!F.best || time < F.best) {
        best = true;
        F.best = time;
      }
      if (!F.done) {
        F.done = true;
        ruby = RUBY_FIRST;
      }
    }
    S.crystals += cry;
    S.rubies += ruby;
    this.app.saveNow && this.app.saveNow();
    this.app.sfx.play(done ? 'win' : 'lose');
    const el = $('fhEnd');
    if (!el) return;
    el.innerHTML = `<b>${done ? 'THROUGH THE FIELD' : 'SHIELDS DOWN'}</b>
      <p>${done ? `Time <em>${time} s</em>${best ? ' · <em class="fh-best">your best yet</em>' : ` · best ${F.best} s`}` : `You flew ${Math.round(clamp(-this.z / LEN, 0, 1) * 100)}% of the way`}</p>
      <p>Rings ${this.got} of ${RINGS} · <b class="t-cry">+${cry}</b> crystals${ruby ? ` · <b class="t-ruby">+${ruby}</b> rubies for your first run through` : ''}</p>
      <div class="fh-btns"><button class="btn primary" id="fhAgain">Fly again</button><button class="btn ghost" id="fhBack">Back to the bridge</button></div>`;
    el.classList.remove('hidden');
    $('fhAgain').onclick = () => {
      el.classList.add('hidden');
      this.flyT = 0;
      this.reset();
    };
    $('fhBack').onclick = () => this.ow.leaveFlight();
  }

  dispose() {
    this.hud(false);
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map && !o.isSprite) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}
