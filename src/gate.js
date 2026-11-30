// The first crossing to a new dome. The Gate Warden guards Sol's road: the ship holds its
// place in the wormhole while the Warden, at the far end, fires walls of fire with one gap
// in them (fly through the gap) and crystal shards (dodge them). Orbs of light are crystals.
// Survive to chart the route; after that, trips along it are quick.
import * as THREE from 'three';
import { TAU, clamp, damp, glow } from './util.js';
import { crystalPoint, crystalMaterial } from './crystal.js';

export const GATE = { shipZ: -60, wardenZ: 66, dur: 24, reach: 3.2 };

const ringVS = `varying vec2 vP;
  void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ringFS = `uniform vec2 uHole; uniform float uR; uniform float uT; uniform float uFade; uniform float uNear; varying vec2 vP;
  void main(){
    float d = length(vP - uHole);
    if (d < uR) discard;
    float rim = 1.0 - smoothstep(uR, uR + 0.55, d);
    float r = length(vP);
    float a = atan(vP.y, vP.x);
    float fl = 0.5 + 0.5 * sin(a * 9.0 + uT * 8.0 + r * 2.2) * sin(a * 4.0 - uT * 5.0 + r);
    vec3 c = mix(vec3(1.0, 0.28, 0.05), vec3(1.0, 0.78, 0.32), fl) * (0.8 + rim * 1.6 * (1.0 - uNear));
    c = mix(c, vec3(1.1, 2.2, 2.4), rim * uNear);
    float edge = smoothstep(6.3, 5.7, r);
    float body = mix(0.3, 0.82, uNear) + 0.15 * fl;
    gl_FragColor = vec4(c, min(1.0, body + rim * 0.5) * edge * uFade);
  }`;

const KEYS = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1] };

export class GateRun {
  constructor(ow, onEnd) {
    this.ow = ow;
    this.app = ow.app;
    this.onEnd = onEnd;
    this.g = new THREE.Group();
    ow.tunnel.add(this.g);
    this.t = 0;
    this.hull = 3;
    this.orbs = 0;
    this.u = this.v = this.tu = this.tv = 0; // the ship's offset from the tunnel's centre, and where it is steering
    this.vu = this.vv = 0;
    this.inv = 0; // a moment of safety after a hit
    this.shake = 0;
    this.flash = 0;
    this.over = false;
    this.obs = [];
    this.nextRing = 2.4;
    this.nextShard = 1.5;
    this.nextOrb = 0.6;
    this.lastHole = new THREE.Vector2(0, 0);
    this.keys = new Set();
    this.c = new THREE.Vector3();
    this.ringGeo = new THREE.CircleGeometry(6.3, 56);
    this.shardGeo = crystalPoint(2.0, 0.42, 7).translate(0, -1.0, 0);
    this.shardMat = crystalMaterial(0xc9a8ff, 2.4);
    this.orbGeo = new THREE.SphereGeometry(0.34, 12, 8);
    this.orbMat = new THREE.MeshBasicMaterial({ color: glow(0x7ff0ff, 3), fog: false });
    this.buildWarden();
    // where you will cross the next wall: green inside its gap, red outside it
    this.retOk = glow(0x6fffb0, 2.2);
    this.retBad = glow(0xff4a3a, 2.2);
    this.reticle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 28), new THREE.MeshBasicMaterial({ color: this.retOk.clone(), transparent: true, opacity: 0.95, depthTest: false, fog: false }));
    this.reticle.renderOrder = 10;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.08, 10), this.reticle.material);
    dot.renderOrder = 10;
    this.reticle.add(dot);
    this.reticle.visible = false;
    this.g.add(this.reticle);
    // a darker, violet wormhole so the fire and the shards stand out
    const U = ow.tunMat.uniforms;
    this.was = { a: U.uA.value.clone(), b: U.uB.value.clone(), exit: ow.tunExit.material.color.clone() };
    U.uA.value.set(0x7a3aff);
    U.uB.value.set(0x0c0418);
    U.uDim.value = 0.5;
    ow.tunExit.material.color.copy(glow(0xff8a5a, 1.1));
    this.onKey = (e) => {
      const k = e.key.toLowerCase();
      if (!KEYS[k]) return;
      if (e.type === 'keydown') this.keys.add(k);
      else this.keys.delete(k);
      e.preventDefault();
    };
    addEventListener('keydown', this.onKey);
    addEventListener('keyup', this.onKey);
    this.app.ui.gateHud(true);
    this.app.ui.gateUpdate(0, this.hull, 0);
    this.app.ui.gateMsg('THE GATE WARDEN', 'It guards the road. Fly through the gaps in its fire.', '', 2.6);
    this.app.sfx.play('boss');
  }

  // the tunnel twists (see the wormhole shader in overworld.js): its centre at depth z
  centre(z, out) {
    const T = this.ow.tunMat.uniforms.uTime.value;
    return out.set(Math.sin(z * 0.045 + T * 0.7) * 2.2, Math.cos(z * 0.038 + T * 0.5) * 2.0, z);
  }

  buildWarden() {
    const W = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a121a, roughness: 0.5, metalness: 0.3, emissive: 0x1c0608, fog: false });
    const hot = new THREE.MeshBasicMaterial({ color: glow(0xff5a1a, 2.2), fog: false });
    this.wRing = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.42, 10, 56), dark);
    this.wInner = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.1, 6, 56), hot);
    this.claws = new THREE.Group();
    const claw = new THREE.ConeGeometry(0.34, 1.8, 5);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const c = new THREE.Mesh(claw, dark);
      c.position.set(Math.cos(a) * 3.45, Math.sin(a) * 3.45, 0);
      c.rotation.z = a + Math.PI / 2; // tips point at the eye
      this.claws.add(c);
    }
    this.eyeBase = glow(0xff7a2a, 2.6);
    this.eyeHot = glow(0xfff0d0, 4);
    this.eyeMat = new THREE.MeshBasicMaterial({ color: this.eyeBase.clone(), fog: false });
    this.eye = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), this.eyeMat);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0x120404, fog: false }));
    pupil.scale.set(0.7, 3, 0.5);
    pupil.position.z = -1.12;
    this.eye.add(pupil);
    W.add(this.wRing, this.wInner, this.claws, this.eye);
    W.scale.setScalar(0.01);
    this.warden = W;
    this.g.add(W);
  }

  // input: the ship flies to where the mouse points; a finger drags the ship, so it never hides it.
  // u and v are the ship's offset from the tunnel's centre as you see it: u to the right, v up.
  pointer(e, kind) {
    const W = this.ow.vw || innerWidth, H = this.ow.vh || innerHeight, R = GATE.reach;
    if (e.pointerType === 'mouse') {
      if (kind !== 'up') this.mouse = { x: e.clientX, y: e.clientY };
      return;
    }
    this.mouse = null;
    if (kind === 'down') this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    else if (kind === 'move' && this.drag && this.drag.id === e.pointerId) {
      const s = (R * 2.6) / Math.min(W, H);
      this.tu += (e.clientX - this.drag.x) * s;
      this.tv -= (e.clientY - this.drag.y) * s;
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    } else if (kind === 'up') this.drag = null;
    this.keepIn();
  }

  // the point on the ship's plane under the cursor becomes the target (the camera follows the ship a
  // little, so this is solved again every frame and settles with the ship right under the cursor)
  aim(m) {
    const cam = this.ow.camera, rect = this.app.canvas.getBoundingClientRect();
    this.ray = this.ray || new THREE.Raycaster();
    this.ray.setFromCamera(new THREE.Vector2(((m.x - rect.left) / rect.width) * 2 - 1, -((m.y - rect.top) / rect.height) * 2 + 1), cam);
    const r = this.ray.ray, P = this.ow.tunnel.position;
    if (r.direction.z < 1e-4) return;
    const k = (P.z + GATE.shipZ - r.origin.z) / r.direction.z;
    const c = this.centre(GATE.shipZ, this.c2 || (this.c2 = new THREE.Vector3()));
    this.tu = -(r.origin.x + r.direction.x * k - P.x - c.x);
    this.tv = r.origin.y + r.direction.y * k - P.y - c.y;
    this.keepIn();
  }

  keepIn() {
    const d = Math.hypot(this.tu, this.tv), R = GATE.reach;
    if (d > R) {
      this.tu *= R / d;
      this.tv *= R / d;
    }
  }

  spawnRing(k) {
    const r = 2.0 - k * 0.45;
    // the gap opens somewhere new each time, so you always have to move
    let x = 0, y = 0;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 2.4;
      x = Math.cos(a) * rr;
      y = Math.sin(a) * rr;
      if (Math.hypot(x - this.lastHole.x, y - this.lastHole.y) > 1.9) break;
    }
    this.lastHole.set(x, y);
    const mat = new THREE.ShaderMaterial({
      vertexShader: ringVS, fragmentShader: ringFS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uHole: { value: new THREE.Vector2(-x, y) }, uR: { value: r }, uT: { value: 0 }, uFade: { value: 0 }, uNear: { value: 0 } },
    });
    const m = new THREE.Mesh(this.ringGeo, mat);
    this.g.add(m);
    this.obs.push({ kind: 'ring', m, z: GATE.wardenZ - 1.5, sp: 30 + k * 8, x, y, r, age: 0 });
    this.flash = 1;
    this.app.sfx.play('bossfire');
  }

  spawnShard(k) {
    let x, y;
    if (Math.random() < 0.5) {
      // aimed at where you are now
      x = this.u + (Math.random() - 0.5) * 1.2;
      y = this.v + (Math.random() - 0.5) * 1.2;
    } else {
      const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * GATE.reach;
      x = Math.cos(a) * rr;
      y = Math.sin(a) * rr;
    }
    const m = new THREE.Mesh(this.shardGeo, this.shardMat);
    m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    this.g.add(m);
    this.obs.push({ kind: 'shard', m, z: GATE.wardenZ - 3, sp: 40 + k * 10, x, y, age: 0 });
  }

  spawnOrb() {
    const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * GATE.reach * 0.9;
    const m = new THREE.Mesh(this.orbGeo, this.orbMat);
    this.g.add(m);
    this.obs.push({ kind: 'orb', m, z: GATE.wardenZ - 4, sp: 36, x: Math.cos(a) * rr, y: Math.sin(a) * rr, age: 0 });
  }

  update(dt) {
    const G = GATE, c = this.c;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const k = clamp(this.t / 20, 0, 1);

    // steering
    let ku = 0, kv = 0;
    for (const key of this.keys) {
      ku += KEYS[key][0];
      kv += KEYS[key][1];
    }
    if (ku || kv) {
      this.mouse = null;
      this.tu += ku * 7 * dt;
      this.tv += kv * 7 * dt;
      this.keepIn();
    }
    if (this.mouse && !this.over) this.aim(this.mouse);
    const pu = this.u, pv = this.v;
    if (!this.over) {
      this.u = damp(this.u, this.tu, 9, dt);
      this.v = damp(this.v, this.tv, 9, dt);
    }
    this.vu = (this.u - pu) / dt;
    this.vv = (this.v - pv) / dt;

    // the Warden fires until the last seconds, then falls back and lets you pass
    if (!this.over && this.t < G.dur - 3.6) {
      if ((this.nextRing -= dt) <= 0) {
        this.spawnRing(k);
        this.nextRing = 2.5 - k * 0.8;
      }
      if ((this.nextShard -= dt) <= 0) {
        this.spawnShard(k);
        this.nextShard = 1.5 - k * 0.6;
      }
    }
    if (!this.over && this.t < G.dur - 2 && (this.nextOrb -= dt) <= 0) {
      this.spawnOrb();
      this.nextOrb = 0.75;
    }

    // the next wall to reach you is the one that matters
    let near = null;
    for (const o of this.obs) if (o.kind === 'ring' && !o.passed && (!near || o.z < near.z)) near = o;
    for (const o of this.obs) {
      const pz = o.z;
      o.z -= o.sp * dt;
      o.age += dt;
      this.centre(o.z, c);
      if (o.kind === 'ring') {
        o.m.position.set(c.x, c.y, o.z);
        const u = o.m.material.uniforms;
        u.uT.value = this.t;
        u.uFade.value = Math.min(1, o.age / 0.35) * clamp((o.z - (G.shipZ - 12)) / 8, 0, 1) * (1 - 0.55 * clamp((o.z - G.shipZ) / 120, 0, 1));
        u.uNear.value = damp(u.uNear.value, o === near ? 1 : 0, 6, dt);
      } else {
        o.m.position.set(c.x - o.x, c.y + o.y, o.z);
        o.m.rotation.x += dt * 2.4;
        o.m.rotation.y += dt * 1.7;
        if (o.kind === 'orb') o.m.scale.setScalar(1 + Math.sin(this.t * 9 + o.x) * 0.15);
      }
      // it reaches the ship this frame
      if (!this.over && !o.passed && pz > G.shipZ && o.z <= G.shipZ) {
        o.passed = true;
        const d = Math.hypot(this.u - o.x, this.v - o.y);
        if (o.kind === 'ring') {
          if (d > o.r - 0.45) this.hit();
          else this.app.sfx.play('tick');
        } else if (o.kind === 'shard') {
          if (d < 1.15) this.hit();
        } else if (d < 1.4) {
          this.orbs++;
          o.dead = true;
          this.app.sfx.play('crystal');
        }
      }
      if (o.z < G.shipZ - 20) o.dead = true;
    }
    // the aim marker sits on the next wall, right where the ship would meet it
    if (near && !this.over && near.z - G.shipZ < 110) {
      this.centre(near.z, c);
      this.reticle.position.set(c.x - this.u, c.y + this.v, near.z - 0.1);
      this.reticle.scale.setScalar(1 + (near.z - G.shipZ) / 45);
      const inGap = Math.hypot(this.u - near.x, this.v - near.y) <= near.r - 0.45;
      this.reticle.material.color.copy(inGap ? this.retOk : this.retBad);
      this.reticle.visible = true;
    } else this.reticle.visible = false;
    for (const o of this.obs) {
      if (!o.dead) continue;
      this.g.remove(o.m);
      if (o.kind === 'ring') o.m.material.dispose();
    }
    this.obs = this.obs.filter((o) => !o.dead);

    // the Warden: grows out of the light, glares when it fires, falls back at the end
    const W = this.warden;
    this.centre(G.wardenZ, c);
    const back = clamp((this.t - (G.dur - 3.2)) / 2.6, 0, 1);
    W.position.set(c.x, c.y, G.wardenZ + back * 40);
    W.scale.setScalar(Math.max(0.01, Math.min(1, this.t / 1.2) * (1 - back * 0.7)));
    this.wRing.rotation.z += dt * 0.5;
    this.claws.rotation.z -= dt * (0.8 + k);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.eyeMat.color.copy(this.eyeBase).lerp(this.eyeHot, this.flash);
    this.eye.scale.setScalar(1 + Math.sin(this.t * 3) * 0.06 + this.flash * 0.25);

    // the ship holds its depth; you steer it across the tunnel
    const ship = this.ow.ship, P = this.ow.tunnel.position;
    this.centre(G.shipZ, c);
    ship.position.set(P.x + c.x - this.u, P.y + c.y + this.v, P.z + G.shipZ);
    ship.rotation.set(0, 0, 0);
    const body = this.ow.shipBody;
    body.rotation.z = damp(body.rotation.z, clamp(this.vu * 0.1, -0.8, 0.8), 8, dt);
    body.rotation.x = damp(body.rotation.x, clamp(-this.vv * 0.06, -0.5, 0.5), 8, dt);
    this.ow.trailPts.length = 0; // the ship holds its depth, so a trail would only scribble sideways
    if (this.inv > 0) this.inv -= dt;
    ship.visible = this.inv <= 0 || Math.floor(this.inv * 14) % 2 === 0;

    this.app.ui.gateUpdate(Math.min(1, this.t / G.dur), this.hull, this.orbs);
    if (!this.over && this.t >= G.dur) this.finish(true);
  }

  hit() {
    if (this.inv > 0 || this.over) return;
    this.hull--;
    this.inv = 1.3;
    this.shake = 0.6;
    this.app.sfx.play('hurt');
    this.app.ui.gateHit();
    if (this.hull <= 0) this.finish(false);
  }

  finish(ok) {
    this.over = true;
    this.app.sfx.play(ok ? 'win' : 'lose');
    if (ok) this.app.ui.gateMsg('ROUTE CHARTED', 'The Warden lets you pass. From now on this trip is quick.', 'ok', 3.2);
    else this.app.ui.gateMsg('THROWN BACK', 'The Warden hurled you home and your crystals scattered. Try again when you are ready.', '', 3.6);
    this.onEnd(ok, this.orbs);
  }

  // the camera rides behind the ship, a little wider so you can see what is coming
  camera(cam, dt) {
    const P = this.ow.tunnel.position, c = this.centre(GATE.shipZ, new THREE.Vector3());
    this.shake = Math.max(0, this.shake - dt);
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    cam.position.set(P.x + c.x - this.u * 0.3 + sx, P.y + c.y + this.v * 0.3 + 1.7 + sy, P.z + GATE.shipZ - 8.5);
    cam.up.set(Math.sin(this.t * 0.7) * 0.06 + this.ow.shipBody.rotation.z * 0.08, 1, 0).normalize();
    cam.lookAt(P.x + c.x - this.u * 0.15, P.y + c.y + this.v * 0.15 + 0.4, P.z + GATE.shipZ + 22);
    cam.fov = this.ow.portrait ? 70 : 58;
    cam.updateProjectionMatrix();
  }

  dispose() {
    removeEventListener('keydown', this.onKey);
    removeEventListener('keyup', this.onKey);
    this.ow.tunnel.remove(this.g);
    this.g.traverse((o) => {
      if (o.material) o.material.dispose();
    });
    for (const geo of [this.ringGeo, this.shardGeo, this.orbGeo, this.reticle.geometry, this.reticle.children[0].geometry]) geo.dispose();
    this.ow.ship.visible = true;
    const U = this.ow.tunMat.uniforms;
    U.uA.value.copy(this.was.a);
    U.uB.value.copy(this.was.b);
    U.uDim.value = 1;
    this.ow.tunExit.material.color.copy(this.was.exit);
    this.app.ui.gateHud(false);
  }
}
