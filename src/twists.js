// Mission twists that make each level play differently:
// portals, the golden runner, light rain, meteor showers, rescue pods, boss laser.
import * as THREE from 'three';
import { TAU, rand, dist2, glow, clamp } from './util.js';
import { Batch } from './fx.js';

const swirlVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const swirlFS = `uniform float uTime; uniform vec3 uC; varying vec2 vUv;
  void main(){
    vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
    float s = sin(a * 4.0 + r * 11.0 - uTime * 4.5) * 0.5 + 0.5;
    float alpha = (1.0 - smoothstep(0.15, 1.0, r)) * (0.3 + s * 0.55);
    gl_FragColor = vec4(uC * (1.0 + s * 1.2), alpha);
  }`;

// A rescue's captives: who waits in the pods, what holds them, who comes to take them, and how the
// pod looks. Each world its own; a stage of a world without one (Earth's) keeps the frozen explorers.
export const RESCUE = {
  earth: { one: 'explorer', many: 'explorers', pod: 'ice pod', taker: 'the Greys', shape: 'ice', glass: 0xbfeaff, body: 0xff8a3a, beam: 0xffd27a },
  mars: { one: 'starseed', many: 'starseeds', pod: 'resin cocoon', taker: 'the Mantid', shape: 'cocoon', glass: 0xd8893a, body: 0x9fe0ff, beam: 0x9fe8ff },
  moon: { one: 'sleeper', many: 'sleepers', pod: 'stasis tube', taker: 'the Greys', shape: 'tube', glass: 0xbfe8ff, body: 0xffd9c0, beam: 0xdfe8ff },
  venus: { one: 'Sentinel', many: 'Sentinels', pod: 'Syndicate cage', taker: 'the Syndicate', shape: 'cage', glass: 0xffc860, body: 0xfff0c8, beam: 0xffd88a },
  maldek: { one: 'Maldekian', many: 'Maldekians', pod: 'shard crystal', taker: 'the shades', shape: 'shard', glass: 0xb89aff, body: 0xffe6a0, beam: 0xd6c4ff },
  orion: { one: 'prisoner', many: 'prisoners', pod: 'cell capsule', taker: 'the Hunters', shape: 'cell', glass: 0x9fb8ff, body: 0xff9a5a, beam: 0xbfd0ff },
  saturn: { one: 'envoy', many: 'envoys', pod: 'methane cage', taker: 'the Coalition', shape: 'cage', glass: 0xff9a3a, body: 0xdfe8ff, beam: 0xe8f0ff },
  pleiades: { one: 'Pleiadian', many: 'Pleiadians', pod: 'mirror cell', taker: 'the false light', shape: 'shard', glass: 0x9fc4ff, body: 0xffe0b0, beam: 0xdfe8ff },
  arcturus: { one: 'healer', many: 'healers', pod: 'fever cell', taker: 'the fever', shape: 'cage', glass: 0xff2ec4, body: 0xf0e8dc, beam: 0x8affd8 },
  antares: { one: 'Antarean', many: 'Antareans', pod: 'ash shelter', taker: 'the brood', shape: 'cage', glass: 0xff6a1a, body: 0xe8e2d6, beam: 0xffd0a0 },
  lyra: { one: 'harper', many: 'harpers', pod: 'cage of silence', taker: 'the Coalition', shape: 'cage', glass: 0xffd8a0, body: 0xe8e0f8, beam: 0xdce8ff },
  draco: { one: 'hatchling', many: 'hatchlings', pod: 'hatchery cell', taker: 'the Sovereign’s guard', shape: 'cage', glass: 0x7affd8, body: 0xb8d8c0, beam: 0xd8f0ff },
  sirius: { one: 'Tide Singer', many: 'Tide Singers', pod: 'tide pen', taker: 'the Syndicate', shape: 'cage', glass: 0x4fd8d0, body: 0xd4f2ec, beam: 0xbfe4ff },
  nibiru: { one: 'captive', many: 'captives', pod: 'iron pen', taker: 'the binders', shape: 'cell', glass: 0xff5a3a, body: 0xdfe8ff, beam: 0xffc0a8 },
};
export const rescueOf = (def) => RESCUE[def && def.world] || RESCUE.earth;
const an = (w) => (/^[aeiou]/i.test(w) ? 'An ' : 'A ') + w;

export class Twists {
  constructor(m) {
    this.m = m;
    const sc = m.scene;
    const accent = m.theme.accent;
    this.portals = [];
    this.hazards = [];
    this.pods = [];
    this.cool = 0;
    this.rainT = 0;
    this.rainAcc = 0;
    this.meteorT = 0;
    this.meteorAcc = 0;
    this.rescued = 0;
    this.lost = 0;
    this.podTotal = m.def.pods || 0;
    this.podIdx = 0;
    this.who = rescueOf(m.def);
    this.portalHint = false;

    // portals
    this.swirlMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(accent) } },
      vertexShader: swirlVS, fragmentShader: swirlFS,
    });
    this.ringMat = new THREE.MeshBasicMaterial({ color: glow(accent, 2.6) });
    this.baseMat = new THREE.MeshBasicMaterial({ color: glow(accent, 1.4), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const [a, b] of m.def.portals || []) {
      const A = this.makePortal(a), B = this.makePortal(b);
      A.twin = B;
      B.twin = A;
      this.portals.push(A, B);
    }

    // hazard telegraphs and meteors
    this.warnB = new Batch(
      new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: glow(0xff3d3d, 2.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
      40
    );
    this.fillB = new Batch(
      new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: glow(0xff2a2a, 0.8), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }),
      40
    );
    this.meteorB = new Batch(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: glow(0xffa040, 3.2) }), 40);
    sc.add(this.warnB.mesh, this.fillB.mesh, this.meteorB.mesh);

    // boss laser
    this.laserMat = new THREE.MeshBasicMaterial({ color: glow(0xff2a4a, 2.5), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.laser = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.laserMat);
    this.laser.visible = false;
    sc.add(this.laser);
  }

  makePortal([x, z]) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 8, 48), this.ringMat);
    ring.position.y = 1.35;
    g.add(ring);
    for (let i = 0; i < 6; i++) {
      const chev = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 4), this.ringMat);
      const a = (i / 6) * TAU;
      chev.position.set(Math.cos(a) * 1.25, 1.35 + Math.sin(a) * 1.25, 0);
      chev.rotation.z = a - Math.PI / 2;
      ring.add(chev);
      chev.position.y -= 1.35;
    }
    const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.02, 48), this.swirlMat);
    swirl.position.y = 1.35;
    g.add(swirl);
    const base = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.45, 48).rotateX(-Math.PI / 2), this.baseMat);
    base.position.y = 0.05;
    g.add(base);
    this.m.scene.add(g);
    return { x, z, g, ring, twin: null };
  }

  // ------------------------------------------------------------ events
  start(type) {
    const m = this.m, ui = m.app.ui;
    if (type === 'runner') this.spawnRunner();
    else if (type === 'gemrain') {
      this.rainT = 5;
      ui.banner('LIGHT RAIN!', 'Gems are falling from the sky', 1.8);
      m.app.sfx.play('rare');
    } else if (type === 'meteors') {
      this.meteorT = 10;
      const M = m.theme.meteor || ['METEOR SHOWER', 'Dodge the red circles: they hurt foes too'];
      ui.banner(M[0], M[1], 2);
      m.app.sfx.play('alarm');
    } else if (type === 'pod') this.spawnPod();
  }

  spawnRunner() {
    const m = this.m, P = m.player;
    const a = rand(0, TAU);
    const e = m.spawn('drone', P.x + Math.sin(a) * 13, P.z + Math.cos(a) * 13);
    if (!e) return;
    e.runner = true;
    e.hp = 110 * m.def.hpMul;
    e.speed = 4.7;
    e.r = 0.7;
    e.life = 16;
    e.dropCd = 0;
    m.app.ui.banner('GILDED DRONE!', 'Catch it before it escapes', 1.8);
    m.app.sfx.play('alarm');
  }

  spawnPod() {
    const m = this.m;
    // (never in a building or a rock: its ring must be reachable all round. And two captives at once
    // are never side by side: of a few clear places, the one furthest from the others)
    const obs = m.obstacles || [];
    let x = 0, z = 0, best = -Infinity;
    for (let i = 0; i < 24; i++) {
      const a = rand(0, TAU), r = rand(12, 24), cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      const clear = obs.every((o) => dist2(cx, cz, o.x, o.z) > (o.r + 2.6) ** 2);
      const d = (clear ? 0 : -1e6) + this.pods.reduce((s, p) => Math.min(s, dist2(cx, cz, p.x, p.z)), 1e4);
      if (d > best) [best, x, z] = [d, cx, cz];
      if (clear && !this.pods.length) break;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const W = this.who;
    const ice = this.podShell(W);
    g.add(ice);
    const human = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 8), new THREE.MeshStandardMaterial({ color: W.body }));
    human.position.y = 1.2;
    g.add(human);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.6, 14, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: glow(W.beam, 1.2), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    beam.position.y = 7;
    g.add(beam);
    const prog = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 1.9, 48, 1, 0, TAU).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: glow(W.beam, 2.4), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    prog.position.y = 0.06;
    g.add(prog);
    m.scene.add(g);
    this.pods.push({ x, z, g, ice, prog, p: 0, life: m.def.podLife || 22 });
    // (beyond Earth the takers stand guard: a pack rises round the pod, to be fought through)
    const G = m.def.podGuard;
    if (G) {
      for (let i = 0; i < G.count; i++) {
        const q = (i / G.count) * TAU + rand(-0.3, 0.3), rr = rand(2.6, 4);
        const s = m.spawn(G.enemy, x + Math.cos(q) * rr, z + Math.sin(q) * rr);
        if (s) s.guardOf = true; // (a pod's guard never rises again in Arcturus's fever)
      }
      m.particles.burst(x, 0.5, z, W.glass, 18, 6, 0.16, 0.5, 2);
    }
    m.app.ui.banner(`${W.one.toUpperCase()} TRAPPED`, `Stand by the ${W.pod} to free them`, 2);
    m.app.sfx.play('alarm');
  }

  // what holds a captive, by world: a shell that turns slowly round them (the captive shows through)
  podShell(W) {
    const glass = (o = 0.55) => new THREE.MeshStandardMaterial({ color: W.glass, transparent: true, opacity: o, roughness: 0.15, metalness: 0.1, depthWrite: false });
    const metal = new THREE.MeshStandardMaterial({ color: 0x3a3f4c, roughness: 0.4, metalness: 0.7 });
    const g = new THREE.Group();
    g.position.y = 1.3;
    const add = (geo, mat, y = 0, sc = null, rot = null) => {
      const me = new THREE.Mesh(geo, mat);
      me.position.y = y;
      if (sc) me.scale.set(...sc);
      if (rot) me.rotation.set(...rot);
      g.add(me);
      return me;
    };
    if (W.shape === 'cocoon') {
      // Mars: a lump of amber resin, bound round with strands of the hive
      add(new THREE.SphereGeometry(0.9, 14, 10), glass(0.62), 0, [0.85, 1.35, 0.85]);
      const strand = new THREE.MeshStandardMaterial({ color: 0x8a4a1a, roughness: 0.7 });
      for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.72 - Math.abs(i - 1) * 0.12, 0.05, 5, 20), strand, (i - 1) * 0.5, null, [Math.PI / 2 + (i - 1) * 0.3, 0, 0]);
    } else if (W.shape === 'tube') {
      // the Moon: a Grey stasis tube, metal at its foot and its head
      add(new THREE.CylinderGeometry(0.62, 0.62, 2.2, 18, 1, true), glass(0.45));
      add(new THREE.CylinderGeometry(0.75, 0.8, 0.28, 18), metal, -1.2);
      add(new THREE.CylinderGeometry(0.72, 0.68, 0.24, 18), metal, 1.15);
      add(new THREE.TorusGeometry(0.64, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: glow(W.beam, 1.6) }), 0.6, null, [Math.PI / 2, 0, 0]);
    } else if (W.shape === 'cage') {
      // Venus: a Syndicate cage of gold bars
      const bar = new THREE.MeshStandardMaterial({ color: W.glass, roughness: 0.3, metalness: 0.85 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        add(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 6), bar, 0).position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7);
      }
      add(new THREE.TorusGeometry(0.7, 0.07, 6, 24), bar, 1.15, null, [Math.PI / 2, 0, 0]);
      add(new THREE.TorusGeometry(0.7, 0.07, 6, 24), bar, -1.15, null, [Math.PI / 2, 0, 0]);
      add(new THREE.ConeGeometry(0.75, 0.5, 8), bar, 1.45);
    } else if (W.shape === 'shard') {
      // Maldek: a tall shard of violet crystal grown round them, glowing from within (plain violet
      // glass vanished on Maldek's violet dust)
      const sm = glass(0.66);
      sm.emissive = new THREE.Color(W.glass);
      sm.emissiveIntensity = 0.75;
      add(new THREE.OctahedronGeometry(1, 0), sm, 0.1, [0.7, 1.9, 0.7], [0, 0, 0.08]);
      add(new THREE.OctahedronGeometry(0.4, 0), sm, -0.7, [0.6, 1.3, 0.6]).position.x = 0.62;
      add(new THREE.TorusGeometry(0.85, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: glow(W.beam, 1.8) }), -1.2, null, [Math.PI / 2, 0, 0]);
    } else if (W.shape === 'cell') {
      // Orion: a Syndicate cell capsule, a red light on its roof
      add(new THREE.BoxGeometry(1.25, 2.2, 1.25), glass(0.42));
      add(new THREE.BoxGeometry(1.45, 0.22, 1.45), metal, -1.2);
      add(new THREE.BoxGeometry(1.45, 0.22, 1.45), metal, 1.2);
      add(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: glow(0xff3a3a, 2) }), 1.4);
    } else {
      // Earth: a block of ice
      add(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: W.glass, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1 }), 0, [0.9, 1.5, 0.9]);
    }
    return g;
  }

  // a pod freed or lost: gone from the scene, its meshes let go
  dropPod(pod) {
    this.m.scene.remove(pod.g);
    pod.g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }

  // ------------------------------------------------------------ frame
  update(dt) {
    const m = this.m, P = m.player, t = m.clock;
    this.swirlMat.uniforms.uTime.value = t;
    // portals
    this.cool -= dt;
    for (const p of this.portals) {
      p.ring.rotation.z += dt * (this.cool > 0 ? 0.5 : 2);
      if (!this.portalHint && dist2(P.x, P.z, p.x, p.z) < 36 && m.phase === 'play') {
        this.portalHint = true;
        m.app.ui.toast('Step into a portal to jump across the arena', 3);
      }
      if (this.cool <= 0 && !P.dead && m.phase === 'play' && !(m.duel && m.duel.on) && dist2(P.x, P.z, p.x, p.z) < 1.25 * 1.25) this.teleport(p);
    }
    // light rain
    if (this.rainT > 0 && m.phase === 'play') {
      this.rainT -= dt;
      this.rainAcc += dt * 7;
      while (this.rainAcc >= 1) {
        this.rainAcc -= 1;
        const a = rand(0, TAU), r = rand(1.5, 9);
        m.pickups.push({ kind: 'xp', v: 2, x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r, t: 0, mag: false, sp: 0, fall: 0.6 });
      }
    }
    // meteor shower
    if (this.meteorT > 0 && m.phase === 'play') {
      this.meteorT -= dt;
      this.meteorAcc += dt * 2.4;
      while (this.meteorAcc >= 1) {
        this.meteorAcc -= 1;
        const x = clamp(P.x + P.vx * 0.9 + rand(-7, 7), -34, 34), z = clamp(P.z + P.vz * 0.9 + rand(-7, 7), -34, 34);
        this.hazards.push({ x, z, r: 2.3, t: 0, delay: 1.3, dmg: 20 });
      }
    }
    this.warnB.begin();
    this.fillB.begin();
    this.meteorB.begin();
    for (const h of this.hazards) {
      h.t += dt;
      const k = Math.min(1, h.t / h.delay);
      this.warnB.push(h.x, 0.07, h.z, 0, h.r, 1, h.r);
      this.fillB.push(h.x, 0.06, h.z, 0, h.r * k, 1, h.r * k);
      // "ring" hazards are only a warning for a boss attack; the boss deals the damage
      if (!h.ring) this.meteorB.push(h.x + (1 - k) * 6, 0.5 + (1 - k) * 22, h.z - (1 - k) * 3, t * 5, 1 + k * 0.3);
      if (h.t >= h.delay) {
        h.done = true;
        if (!h.ring) this.explode(h);
      }
    }
    this.hazards = this.hazards.filter((h) => !h.done);
    this.warnB.end();
    this.fillB.end();
    this.meteorB.end();
    // rescue pods
    for (const pod of this.pods) {
      pod.life -= dt;
      pod.ice.rotation.y += dt;
      const near = !P.dead && dist2(P.x, P.z, pod.x, pod.z) < 2.2 * 2.2;
      pod.p = clamp(pod.p + (near ? dt / 1.8 : -dt * 0.4), 0, 1);
      pod.prog.scale.setScalar(0.4 + pod.p * 0.6);
      pod.prog.material.opacity = 0.35 + pod.p * 0.65;
      if (pod.p >= 1) this.rescue(pod);
      else if (pod.life <= 0) {
        pod.done = true;
        this.lost++;
        this.dropPod(pod);
        m.app.ui.toast(`${an(this.who.one)} was taken by ${this.who.taker}…`, 2.5);
      }
    }
    this.pods = this.pods.filter((p) => !p.done);
    // boss laser
    this.updateLaser(dt);
  }

  teleport(p) {
    const m = this.m, P = m.player, to = p.twin;
    const sp = Math.hypot(P.vx, P.vz);
    const ox = sp > 0.5 ? (P.vx / sp) * 2 : 0, oz = sp > 0.5 ? (P.vz / sp) * 2 : 2;
    m.particles.burst(P.x, 1, P.z, m.theme.accent, 24, 6, 0.15, 0.5, 3);
    m.rings.spawn(p.x, p.z, 4, m.theme.accent, 0.4);
    P.x = to.x + ox;
    P.z = to.z + oz;
    P.invuln = Math.max(P.invuln, 0.8);
    this.cool = 2.2;
    m.particles.burst(P.x, 1, P.z, m.theme.accent, 24, 6, 0.15, 0.5, 3);
    m.rings.spawn(to.x, to.z, 4, m.theme.accent, 0.4);
    m.app.flash(0.25);
    m.app.sfx.play('portal');
  }

  explode(h) {
    const m = this.m, P = m.player;
    if (dist2(P.x, P.z, h.x, h.z) < h.r * h.r) m.damagePlayer(h.dmg);
    for (const e of m.query(h.x, h.z, h.r + 1).slice()) {
      if (e.dead) continue;
      const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz) || 0.1;
      if (d < h.r + e.r) m.hit(e, 55, (dx / d) * 9, (dz / d) * 9);
    }
    m.particles.burst(h.x, 0.5, h.z, 0xffa040, 16, 8, 0.18, 0.6, 4);
    m.rings.spawn(h.x, h.z, h.r * 1.4, 0xffa040, 0.35);
    m.shake = Math.max(m.shake, 0.3);
    m.app.sfx.play('boom');
  }

  rescue(pod) {
    const m = this.m;
    pod.done = true;
    this.dropPod(pod);
    this.rescued++;
    m.crystalsGot += 8;
    m.hp = Math.min(m.stats.maxHp, m.hp + 20);
    if (m.beacon) m.beacon.hp = Math.min(m.beacon.max, m.beacon.hp + m.beacon.max * 0.08);
    for (let i = 0; i < 6; i++) m.pickups.push({ kind: 'xp', v: 3, x: pod.x + rand(-1.5, 1.5), z: pod.z + rand(-1.5, 1.5), t: 0, mag: false, sp: 0 });
    m.particles.burst(pod.x, 1.5, pod.z, this.who.beam, 30, 7, 0.18, 0.8, 4);
    m.app.ui.banner(`${this.who.one.toUpperCase()} RESCUED ${this.rescued}/${this.podTotal}`, '+8 ◆ · +20 health' + (m.beacon ? ' · beacon repaired' : ''), 2);
    m.app.sfx.play('rare');
  }

  // ------------------------------------------------------------ boss laser
  fireLaser(B) {
    const P = this.m.player;
    this.laserShot = { x: B.x, z: B.z, ang: Math.atan2(P.x - B.x, P.z - B.z), len: 34, t: 0, hit: false };
    if (this.m.warn) this.m.warn.lane(B.x, B.z, this.laserShot.ang, 34, 1.8, 1.1);
    this.m.app.sfx.play('alarm');
  }

  updateLaser(dt) {
    const L = this.laserShot, m = this.m;
    if (!L) {
      this.laser.visible = false;
      return;
    }
    L.t += dt;
    const warm = 1.1, fire = 0.4;
    const active = L.t > warm;
    const w = active ? 1.8 : 0.18 + Math.sin(L.t * 40) * 0.05;
    const dx = Math.sin(L.ang), dz = Math.cos(L.ang);
    this.laser.visible = true;
    this.laser.position.set(L.x + dx * L.len * 0.5, active ? 1.2 : 0.09, L.z + dz * L.len * 0.5);
    this.laser.rotation.set(0, L.ang, 0);
    this.laser.scale.set(w, 1, L.len);
    this.laserMat.opacity = active ? 0.9 : 0.55;
    if (active && !L.hit) {
      const P = m.player;
      const px = P.x - L.x, pz = P.z - L.z;
      const along = px * dx + pz * dz;
      const perp = Math.abs(px * dz - pz * dx);
      if (along > 0 && along < L.len && perp < 1.1) {
        L.hit = true;
        m.damagePlayer(24);
      }
      if (L.t < warm + 0.05) {
        m.shake = Math.max(m.shake, 0.4);
        m.app.sfx.play('boom');
      }
    }
    if (L.t > warm + fire) this.laserShot = null;
  }
}
