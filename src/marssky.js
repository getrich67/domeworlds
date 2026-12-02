// Mars' sky (data.js: MSN, MPH, MDE): the trials in its sun and its two moons, each a place of its own.
// They play as stages (weapons, the swarm, level-ups); each adds its own twist, asked every frame like
// a special stage's rule (mission.js: this.twist): update, pullPlayer, onKill.
//  - The Far Sun: a small, pale, cold sun. Its light is thin: the arena slowly darkens round the hero,
//    and only its scarce photons push the dark back. Sunspots, dark stains, slide across the floor,
//    drinking the light and burning whoever stands in them. Its coronal wisps burst into embers.
//  - Phobos: a racing moon of grey-rust rock scored with grooves, the great crater Stickney a pit in
//    the middle that pulls at everything. Every 20 s Mars rises over the rim and floods it red: the
//    swarm surges. Its groove-runners charge in straight lines.
//  - Deimos: a small, dim, dusty moon with Mars huge in its sky. Banks of dust drift across it; its
//    dust-stalkers wait inside them and pounce.
import * as THREE from 'three';
import { TAU, clamp, rand, lerp, damp, glow, softDot, part, mergeParts } from './util.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  cap: (r, l, cs = 3, rs = 8) => new THREE.CapsuleGeometry(r, l, cs, rs),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
};
// Mars' sky colours: the far sun's pale gold, Mars' rust, Phobos' grey-rust, Deimos' dust
export const FAR = 0xffe2a8, RUST = 0xd8603a, DUST = 0xb89878;

// ---------------------------------------------------------------- foes
// a coronal wisp: a pale ball of light with a tail of fire (it bursts into embers when it falls)
export function cwispGeo() {
  const body = mergeParts([
    part(G.sphere(0.34, 12, 10), 0x8a5a2a, [0, 0.9, 0]),
    part(G.cone(0.22, 0.8, 6), 0x6a3a1a, [0, 0.85, -0.5], [-Math.PI / 2, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.24, 10, 8), glow(FAR, 2.4), [0, 0.9, 0.08]),
    part(G.cone(0.14, 0.6, 5), glow(0xffa860, 1.8), [0, 0.88, -0.45], [-Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}
// a groove-runner: a low, flat beetle of Phobos' rock, its back cracked with rust-light
export function grunnerGeo() {
  const body = mergeParts([
    part(G.sphere(0.42, 12, 8), 0x5a4a46, [0, 0.32, 0], [0, 0, 0], [1, 0.45, 1.35]),
    part(G.sphere(0.2, 10, 8), 0x4a3c3a, [0, 0.34, 0.52], [0, 0, 0], [1, 0.7, 1]),
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => part(G.cone(0.05, 0.42, 4), 0x3a2e2c, [s * 0.4, 0.18, 0.3 - i * 0.3], [0, 0, s * 1.2]))),
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.05, 0.03, 0.8), glow(RUST, 2.2), [0, 0.52, 0]),
    part(G.sphere(0.04, 6, 5), glow(0xffd0a0, 2.6), [0.08, 0.42, 0.68]),
    part(G.sphere(0.04, 6, 5), glow(0xffd0a0, 2.6), [-0.08, 0.42, 0.68]),
  ]);
  return { body, glow: glowGeo };
}
// a dust-stalker: a thin, hunched shape wrapped in dust, long arms, two pale eyes
export function duskerGeo() {
  const body = mergeParts([
    part(G.cone(0.38, 1.2, 7), 0x7a6650, [0, 0.62, 0]),
    part(G.sphere(0.24, 10, 8), 0x6a5844, [0, 1.3, 0.12], [0.4, 0, 0], [1, 0.9, 1.2]),
    ...[-1, 1].map((s) => part(G.cap(0.05, 0.9, 2, 6), 0x5a4a38, [s * 0.36, 0.86, 0.26], [0.9, 0, s * 0.3])),
  ]);
  const glowGeo = mergeParts([-1, 1].map((s) => part(G.sphere(0.04, 6, 5), glow(0xe8f0ff, 2.6), [s * 0.08, 1.34, 0.36])));
  return { body, glow: glowGeo };
}

export function makeTwist(m) {
  const t = m.def.twist;
  if (t === 'farsun') return new FarSun(m);
  if (t === 'phobos') return new Phobos(m);
  if (t === 'deimos') return new Deimos(m);
  return null;
}

function drop(scene, g) {
  scene.remove(g);
  g.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
}
const sprite = (col, op, size, blend = THREE.AdditiveBlending) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: col, transparent: true, opacity: op, blending: blend, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
};

// ================================================================ The Far Sun
const DARK_RISE = 0.022, DARK_BACK = 0.22;
class FarSun {
  constructor(m) {
    this.m = m;
    this.dark = 0;
    this.spots = [];
    this.spotT = 18;
    this.burnT = 0;
    const g = (this.g = new THREE.Group());
    m.scene.add(g);
    // the sun's own sky: a pale disc of it far overhead, thin rays
    const sky = sprite(new THREE.Color(FAR), 0.35, 120);
    sky.position.set(0, 60, -120);
    g.add(sky);
    // the dark itself: a veil round the hero, clear near them and black beyond, closing in as it grows
    this.veilU = { uDark: { value: 0 }, uIn: { value: 30 } };
    this.veil = new THREE.Mesh(new THREE.CircleGeometry(90, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.veilU,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uDark; uniform float uIn; varying vec2 vP;
        void main(){ float r = length(vP); float a = smoothstep(uIn, uIn + 9.0, r) * uDark * 0.94;
          gl_FragColor = vec4(0.02, 0.012, 0.02, a); }`,
    }));
    this.veil.position.y = 2.2;
    this.veil.renderOrder = 5;
    g.add(this.veil);
    this.hemi0 = m.hemi.intensity;
    this.sun0 = m.sun.intensity;
    this.fogC = m.scene.fog.color.clone();
    this.bg = m.scene.background.clone();
    this.spotMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // (a sunspot: a black heart, a brown penumbra of streaks, a thin hot rim)
      fragmentShader: `uniform float uT; varying vec2 vP;
        void main(){ float r = length(vP) / 3.4, a = atan(vP.y, vP.x);
          float pen = smoothstep(1.0, 0.55, r) * (0.7 + 0.3 * sin(a * 14.0 + uT));
          float core = smoothstep(0.5, 0.35, r);
          float rim = exp(-pow((r - 0.98) * 14.0, 2.0));
          vec3 c = mix(vec3(0.25, 0.12, 0.05), vec3(0.0), core) + vec3(1.0, 0.55, 0.2) * rim * 0.9;
          gl_FragColor = vec4(c, clamp(pen * 0.85 + core + rim * 0.6, 0.0, 0.95)); }`,
    });
    m.app.ui.banner('THE FAR SUN', 'Its light is thin: gather its photons, or the dark closes in', 3, true);
  }

  // a photon gathered pushes the dark back (the photon storm counts it; the twist hears it here).
  // Three in quick succession: a SUNBURST burns everything near. The dark driven right back: FULL LIGHT.
  photon() {
    const m = this.m, P = m.player, was = this.dark;
    this.dark = Math.max(0, this.dark - DARK_BACK);
    m.rings.spawn(P.x, P.z, 10, FAR, 0.5);
    this.streak = m.clock - (this.lastAt ?? -99) < 6 ? (this.streak || 0) + 1 : 1;
    this.lastAt = m.clock;
    if (this.streak >= 3) {
      this.streak = 0;
      m.src = 'trait';
      for (const e of m.query(P.x, P.z, 9).slice()) if (!e.dead) m.hit(e, 60 * m.stats.dmg, 0, 0);
      m.src = null;
      m.rings.spawn(P.x, P.z, 9, FAR, 0.6);
      m.particles.burst(P.x, 1.2, P.z, FAR, 40, 9, 0.16, 0.7, 3);
      m.app.flash(0.35);
      m.app.ui.multikill('SUNBURST', null, 1.4);
      m.app.sfx.play('flash');
    }
    if (was > 0.5 && this.dark < 0.05) {
      m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.1);
      m.app.ui.multikill('FULL LIGHT', null, 1.2);
      m.app.sfx.play('rare');
    }
  }

  update(dt) {
    const m = this.m, P = m.player;
    if (m.special && m.special.got !== this.got) {
      if (this.got !== undefined && m.special.got > this.got) this.photon();
      this.got = m.special.got;
    }
    if (m.phase === 'play') this.dark = Math.min(1, this.dark + DARK_RISE * dt);
    const d = this.dark;
    // the light thins: the world dims, the fog closes in, the sky goes black (the hero's own light
    // and the photons stay bright)
    m.hemi.intensity = this.hemi0 * (1 - d * 0.75);
    m.sun.intensity = this.sun0 * (1 - d * 0.8);
    m.scene.fog.color.copy(this.fogC).multiplyScalar(1 - d * 0.85);
    m.scene.background.copy(this.bg).multiplyScalar(1 - d * 0.9);
    m.scene.fog.far = Math.min(m.scene.fog.far, lerp(m.camDist + 80, m.camDist + 26, d));
    this.veil.position.x = P.x;
    this.veil.position.z = P.z;
    this.veilU.uDark.value = Math.min(1, d * 1.15);
    this.veilU.uIn.value = lerp(26, 5.5, d);
    // deep in the dark the cold bites
    if (d > 0.85 && m.phase === 'play') {
      this.burnT -= dt;
      if (this.burnT <= 0) {
        this.burnT = 1;
        m.damagePlayer(m.stats.maxHp * 0.03, 'The cold of the far sun');
      }
    }
    // sunspots: dark stains sliding across the floor (more as the trial goes on)
    this.spotT -= dt;
    if (this.spotT <= 0 && m.phase === 'play' && this.spots.length < 3) {
      this.spotT = rand(14, 20);
      const a = rand(0, TAU), mesh = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48).rotateX(-Math.PI / 2), this.spotMat);
      mesh.position.set(P.x + Math.cos(a) * 18, 0.06, P.z + Math.sin(a) * 18);
      mesh.renderOrder = 1;
      this.g.add(mesh);
      this.spots.push({ mesh, x: mesh.position.x, z: mesh.position.z, a: a + Math.PI + rand(-0.5, 0.5), t: 0 });
      m.app.ui.banner('A SUNSPOT', 'A stain of dark slides across the floor: keep out of it', 1.6);
    }
    this.spotMat.uniforms.uT.value = m.clock;
    for (const S of this.spots) {
      S.t += dt;
      S.a += Math.sin(m.clock * 0.3 + S.t) * 0.2 * dt;
      S.x += Math.cos(S.a) * 2.2 * dt;
      S.z += Math.sin(S.a) * 2.2 * dt;
      const r = Math.hypot(S.x, S.z);
      if (r > 32) S.a = Math.atan2(-S.z, -S.x);
      S.mesh.position.set(S.x, 0.06, S.z);
      S.mesh.scale.setScalar(Math.min(1, S.t * 0.8));
      // inside: it drinks the light and burns
      if (m.phase === 'play' && !P.dead && Math.hypot(P.x - S.x, P.z - S.z) < 3.0) {
        this.dark = Math.min(1, this.dark + 0.12 * dt);
        S.burn = (S.burn || 0) - dt;
        if (S.burn <= 0) {
          S.burn = 0.6;
          m.damagePlayer(9 * m.diff.dmg * m.tier.dmg, 'A sunspot');
        }
      }
      if (S.t > 30) S.done = true;
    }
    for (const S of this.spots) if (S.done) this.g.remove(S.mesh);
    this.spots = this.spots.filter((S) => !S.done);
  }

  // a coronal wisp bursts into embers: it burns whoever stands close
  onKill(e) {
    const m = this.m, P = m.player;
    if (e.type !== 'cwisp') return;
    m.particles.burst(e.x, 0.9, e.z, 0xffb060, 14, 5, 0.12, 0.5, 2);
    if (m.phase === 'play' && Math.hypot(P.x - e.x, P.z - e.z) < 2.2) m.damagePlayer(e.dmg * 0.9, 'Embers of a wisp');
  }

  dispose() {
    drop(this.m.scene, this.g);
  }
}

// ================================================================ Phobos
const PIT_R = 6, RISE_EVERY = 20, RISE_T = 4.5;
class Phobos {
  constructor(m) {
    this.m = m;
    this.riseIn = 12;
    this.riseT = 0;
    const g = (this.g = new THREE.Group());
    m.scene.add(g);
    // the grooves: long shallow scores in the rock, lines of rust-light at their bottoms
    const grooves = [];
    for (let i = 0; i < 9; i++) {
      const z = -30 + i * 7.5 + rand(-1.5, 1.5), len = rand(40, 70), x = rand(-8, 8);
      grooves.push(part(G.box(len, 0.04, 0.5), 0x2a2220, [x, 0.03, z], [0, rand(-0.12, 0.12), 0]));
      grooves.push(part(G.box(len, 0.02, 0.08), glow(RUST, 0.8), [x, 0.05, z], [0, 0, 0]));
    }
    g.add(new THREE.Mesh(mergeParts(grooves), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false })));
    // Stickney: the great crater, a pit in the middle with a raised rim
    const pit = new THREE.Mesh(new THREE.CircleGeometry(PIT_R, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c0808, transparent: true, opacity: 0.85, depthWrite: false }));
    pit.position.y = 0.05;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(PIT_R + 0.4, 0.5, 6, 48).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6a5450 }));
    rim.position.y = 0.1;
    const glowRim = new THREE.Mesh(new THREE.RingGeometry(PIT_R - 0.3, PIT_R, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(RUST, 1.2), transparent: true, opacity: 0.6, depthWrite: false }));
    glowRim.position.y = 0.07;
    g.add(pit, rim, glowRim);
    // Mars, low on the horizon: it rises over the rim and floods the moon red
    this.mars = sprite(new THREE.Color(RUST), 0.0, 90, THREE.NormalBlending);
    this.marsGlow = sprite(new THREE.Color(0xff7040), 0.0, 160);
    this.mars.position.set(0, -20, -110);
    this.marsGlow.position.copy(this.mars.position);
    g.add(this.marsGlow, this.mars);
    this.hemiC = m.hemi.color.clone();
    this.foe0 = m.foeSpeed;
    m.app.ui.banner('MIRROR OF PHOBOS', 'Everything races here · keep out of Stickney\'s pit', 3, true);
  }

  // Stickney pulls (never harder than a hero can run from); its floor burns
  pullPlayer(P, dt) {
    const m = this.m;
    if (P.dead || m.phase !== 'play') return;
    const r = Math.hypot(P.x, P.z);
    if (r < 0.01 || r > 18) return;
    const s = 1.2 * (1 - r / 18);
    P.x -= (P.x / r) * s * dt;
    P.z -= (P.z / r) * s * dt;
    if (r < PIT_R - 0.5) {
      this.burnT = (this.burnT || 0) - dt;
      if (this.burnT <= 0) {
        this.burnT = 0.6;
        m.damagePlayer(m.stats.maxHp * 0.04, 'Stickney\'s pit');
      }
    }
  }

  // the balance bot: out of the pit and its pull, the short way; else the usual steering
  botSteer(mv) {
    const P = this.m.player, r = Math.hypot(P.x, P.z);
    if (r > PIT_R + 2.5) return false;
    mv.x = r > 0.01 ? P.x / r : 1;
    mv.z = r > 0.01 ? P.z / r : 0;
    return true;
  }

  update(dt) {
    const m = this.m;
    // Mars rises: a warning, then four seconds of red light and a surging swarm
    if (this.riseT > 0) {
      this.riseT -= dt;
      if (this.riseT <= 0) {
        m.foeSpeed = this.foe0;
        // (held through it: the red tide passes, and leaves light behind)
        if (m.phase === 'play' && !m.player.dead) {
          m.app.ui.multikill('THE RED TIDE PASSES', null, 1.4);
          m.twists.start('gemrain');
        }
      }
    } else if (m.phase === 'play') {
      this.riseIn -= dt;
      if (this.riseIn <= 0) {
        this.riseIn = RISE_EVERY;
        this.riseT = RISE_T;
        m.foeSpeed = this.foe0 * 1.3;
        m.app.ui.banner('MARS RISES', 'Its red light floods the moon · the swarm surges', 1.8);
        m.app.sfx.play('alarm');
      }
    }
    const k = this.riseT > 0 ? Math.min(1, this.riseT, RISE_T - this.riseT) : 0;
    this.kRise = damp(this.kRise || 0, k, 4, dt);
    this.mars.position.y = lerp(-20, 22, this.kRise);
    this.marsGlow.position.y = this.mars.position.y;
    this.mars.material.opacity = Math.min(1, this.kRise * 1.5);
    this.marsGlow.material.opacity = this.kRise * 0.35;
    m.hemi.color.copy(this.hemiC).lerp(new THREE.Color(0xff6a40), this.kRise * 0.6);
  }

  // a runner broken mid-charge: BROKEN STRIDE, and a little light
  onKill(e) {
    const m = this.m;
    if (e.type !== 'grunner' || !(e.charge && e.charge.t >= 0.65)) return;
    m.floater(e.x, 2, e.z, 'BROKEN STRIDE', true);
    m.crystalsGot += 2;
    m.particles.burst(e.x, 0.6, e.z, RUST, 12, 4, 0.1, 0.5, 2);
  }

  dispose() {
    this.m.foeSpeed = this.foe0;
    drop(this.m.scene, this.g);
  }
}

// ================================================================ Deimos
class Deimos {
  constructor(m) {
    this.m = m;
    this.banks = [];
    this.ambushT = 8;
    const g = (this.g = new THREE.Group());
    m.scene.add(g);
    // Mars, huge in Deimos' sky
    const mars = sprite(new THREE.Color(RUST), 0.85, 140, THREE.NormalBlending);
    mars.position.set(-40, 50, -140);
    g.add(mars, Object.assign(sprite(new THREE.Color(0xff8050), 0.25, 220), {}));
    g.children[1].position.copy(mars.position);
    // banks of dust: stacks of soft, opaque-ish sprites drifting across the floor
    this.dustMat = new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(DUST).multiplyScalar(0.55), transparent: true, opacity: 0.55, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Group(), a = (i / 4) * TAU + rand(-0.4, 0.4), r = rand(10, 24);
      for (let j = 0; j < 9; j++) {
        const s = new THREE.Sprite(this.dustMat);
        s.position.set(rand(-3.5, 3.5), rand(0.6, 2.4), rand(-3.5, 3.5));
        s.scale.setScalar(rand(4, 6.5));
        b.add(s);
      }
      b.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      g.add(b);
      this.banks.push({ g: b, x: b.position.x, z: b.position.z, a: rand(0, TAU) });
    }
    m.app.ui.banner('MIRROR OF DEIMOS', 'Banks of dust drift across it · what waits inside them pounces', 3, true);
  }

  update(dt) {
    const m = this.m, P = m.player;
    for (const B of this.banks) {
      B.a += Math.sin(m.clock * 0.2 + B.x) * 0.15 * dt;
      B.x += Math.cos(B.a) * 1.1 * dt;
      B.z += Math.sin(B.a) * 1.1 * dt;
      if (Math.hypot(B.x, B.z) > 28) B.a = Math.atan2(-B.z, -B.x);
      B.g.position.set(B.x, 0, B.z);
    }
    // a cleared bank thins out, and slowly gathers again
    for (const B of this.banks) {
      if (B.clear > 0) B.clear -= dt;
      const want = B.clear > 0 ? 0.08 : 1;
      B.k = damp(B.k ?? 1, want, 2, dt);
      B.g.scale.setScalar(0.4 + B.k * 0.6);
      B.g.visible = B.k > 0.1;
    }
    // dust-stalkers rise out of a bank near the hero
    this.ambushT -= dt;
    if (this.ambushT <= 0 && m.phase === 'play') {
      this.ambushT = Math.max(5, 9 - m.t / 40);
      const near = this.banks.filter((B) => !(B.clear > 0)).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      if (near && Math.hypot(near.x - P.x, near.z - P.z) < 22) {
        for (let i = 0; i < 2 + Math.floor(m.t / 50); i++) m.spawn('dusker', near.x + rand(-2.5, 2.5), near.z + rand(-2.5, 2.5));
      }
    }
  }

  // Gather near a bank blows it away for a while: THE DUST CLEARS, and what hid in it shows
  onGather() {
    const m = this.m, P = m.player;
    for (const B of this.banks) {
      if (Math.hypot(B.x - P.x, B.z - P.z) > 9 || B.clear > 0) continue;
      B.clear = 12;
      m.app.ui.multikill('THE DUST CLEARS', null, 1.2);
      for (const e of m.enemies) if (!e.dead && e.type === 'dusker' && Math.hypot(e.x - B.x, e.z - B.z) < 6) e.frozen = Math.max(e.frozen || 0, 1.5);
    }
  }

  // a dust-stalker broken before it could pounce: SPOTTED
  onKill(e) {
    if (e.type !== 'dusker' || e.leap) return;
    this.m.floater(e.x, 2, e.z, 'SPOTTED', true);
    this.m.crystalsGot += 1;
  }

  dispose() {
    drop(this.m.scene, this.g);
  }
}
