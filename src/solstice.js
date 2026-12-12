// The Longest Night (data.js NIGHT): midwinter at the old stones. The dark closes in on the stone
// circle from every side; five sun-fires stand round it, one awake at a time. Stand in a fire's circle
// until it burns: each one lit pushes the dark back and leaves a pool of warmth that the dark cannot
// take. Outside the firelight the cold eats at the hero's light. When the fifth fire burns, dawn
// breaks over the dome and the Sun returns, and the one who rode in on the dark comes to keep it.
// (Its guardian is the mission's own: spawnBoss, and the stage is won when it falls.)
import * as THREE from 'three';
import { TAU, clamp, rand, glow, softDot } from './util.js';

export const NIGHT = {
  fires: 5,
  ring: 17, // how far out the sun-fires stand
  fireR: 3.2, // the circle a hero stands in to light one
  need: [9, 11, 13, 15, 17], // seconds in the circle, one after another
  first: 6, // the first fire wakes this far in
  gap: 5, // a breath before the next one wakes
  d0: 30, // the dark's edge at the start (the arena is 38 across from the centre)
  dMax: 33,
  push: 8, // each fire lit pushes the dark back this far
  pool: 5.5, // a lit fire's pool of warmth
  shrink: (t) => 0.17 + t * 0.0005, // how fast the dark comes on (it quickens a little)
  dMin: 12, // it never comes past the stone circle: the stones hold (it is pressure, not a clock)
  cold: 0.05, // of the hero's health each second, out in the dark
  stones: 15, // the sarsens of the circle
  stoneR: 9.6,
};

const NIGHT_COL = { bg: 0x050a18, fog: 0x0b1428 };
// the dawn: sky, fog and light turn warm; the ground is lifted and tinted gold (ground: its colour's multiplier, in linear
// light) and a sunrise wash lies over it, strongest toward the top of the screen where the sun comes up (darkMat uDawn)
const DAWN = { bg: 0xe89a72, fog: 0xc98a70, hemiSky: 0xffe2c4, hemiGround: 0x7a5a40, hemiK: 1.5, sun: 0xffd0a0, sunK: 1.45, ground: [1.35, 1.12, 0.82] };

export class LongNight {
  constructor(m) {
    this.m = m;
    this.o = { ...NIGHT, ...m.def.obj };
    this.D = this.o.d0;
    this.lit = 0;
    this.coldT = 0;
    this.coldSaid = false;
    this.callT = 0;
    this.dawn = null;
    const n = this.o.fires;
    // round the circle in a star's order: each fire wakes across the stones from the one before
    this.fires = Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + i * (2 * TAU / n);
      return { i, x: Math.cos(a) * this.o.ring, z: Math.sin(a) * this.o.ring, k: 0, awake: false, wakeAt: i === 0 ? this.o.first : null, lit: false, on: false, glow: 0 };
    });
    this.build();
  }

  // everything this stage draws is made here, before the first frame (no shader is built mid-battle)
  build() {
    const m = this.m, sc = m.scene;
    this.groups = [];
    // the stone circle: grey sarsens, a lintel across every other pair
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8f9a, roughness: 0.95, metalness: 0 });
    const stones = new THREE.Group();
    const S = this.o.stones;
    for (let i = 0; i < S; i++) {
      const a = (i / S) * TAU + 0.11, x = Math.cos(a) * this.o.stoneR, z = Math.sin(a) * this.o.stoneR;
      const h = 1.9 + ((i * 7) % 5) * 0.1; // (low enough for the camera to see over at a hero inside)
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.25, h, 0.75), stoneMat);
      s.position.set(x, h / 2, z);
      s.rotation.y = -a + Math.PI / 2 + ((i * 13) % 7 - 3) * 0.02;
      s.castShadow = true;
      stones.add(s);
      m.obstacles.push({ x, z, r: 0.75 });
      if (i % 3 === 0 && i + 1 < S) {
        const b = ((i + 0.5) / S) * TAU + 0.11;
        const L = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, (TAU * this.o.stoneR) / S + 1.2), stoneMat);
        L.position.set(Math.cos(b) * this.o.stoneR, 2.35, Math.sin(b) * this.o.stoneR);
        L.rotation.y = -b;
        L.castShadow = true;
        stones.add(L);
      }
    }
    sc.add(stones);
    this.groups.push(stones);

    // the sun-fires: a plinth, a bowl, the fire (white-hot heart, a flame, a halo), a pillar of light
    // over the one that is awake, and its circle on the ground filling as the hero stands in it
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x6f6a66, roughness: 0.9 });
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0x9a7440, roughness: 0.5, metalness: 0.6 });
    this.heartMat = new THREE.MeshBasicMaterial({ color: glow(0xfff2d0, 2.4) });
    this.flameMat = new THREE.MeshBasicMaterial({ color: glow(0xffa040, 1.8), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    this.pillarMat = new THREE.MeshBasicMaterial({ color: glow(0xffd27a, 1.3), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
    const circleShader = {
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uK; uniform float uOn; uniform float uAwake; uniform float uTime; varying vec2 vUv;
        void main(){
          vec2 p = vUv * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
          float f = atan(p.x, p.y) / 6.2831853 + 0.5;
          float band = smoothstep(0.84, 0.88, r) * (1.0 - smoothstep(0.96, 1.0, r));
          float filled = step(f, uK);
          vec3 dim = vec3(0.55, 0.42, 0.3), gold = vec3(1.0, 0.78, 0.36);
          vec3 c = mix(dim, gold * 1.6, filled);
          float a = band * mix(0.45, 0.95, filled) * uAwake;
          float inner = (1.0 - smoothstep(0.0, 0.86, r)) * uOn * (0.16 + 0.06 * sin(uTime * 5.0));
          c = mix(c, gold, inner / max(a + inner, 0.001));
          gl_FragColor = vec4(c, max(a, inner));
        }`,
    };
    const flameGeo = new THREE.ConeGeometry(0.42, 1.5, 10, 1, true).translate(0, 0.75, 0);
    for (const F of this.fires) {
      const g = new THREE.Group();
      g.position.set(F.x, 0, F.z);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 1.0, 10), plinthMat);
      plinth.position.y = 0.5;
      plinth.castShadow = true;
      const bowl = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 8, 20), bowlMat);
      bowl.rotation.x = Math.PI / 2;
      bowl.position.y = 1.08;
      const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), this.heartMat);
      heart.position.y = 1.25;
      const flame = new THREE.Mesh(flameGeo, this.flameMat);
      flame.position.y = 1.1;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0xffb050, 1.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.position.y = 1.4;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 14, 10, 1, true).translate(0, 7, 0), this.pillarMat);
      const circle = new THREE.Mesh(new THREE.PlaneGeometry(this.o.fireR * 2, this.o.fireR * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
        ...circleShader, transparent: true, depthWrite: false,
        uniforms: { uK: { value: 0 }, uOn: { value: 0 }, uAwake: { value: 0 }, uTime: { value: 0 } },
      }));
      circle.position.y = 0.09;
      circle.renderOrder = 1;
      g.add(plinth, bowl, heart, flame, halo, pillar, circle);
      sc.add(g);
      this.groups.push(g);
      m.obstacles.push({ x: F.x, z: F.z, r: 0.9 });
      Object.assign(F, { g, heart, flame, halo, pillar, circle });
    }

    // the dark: one sheet over the floor, clear inside its edge (a faint warmth there), deep blue-black
    // beyond it with a frost-white rim, and a pool of warmth round every fire that burns
    this.darkMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uD: { value: this.D }, uTime: { value: 0 }, uGone: { value: 0 }, uDawn: { value: 0 }, uF: { value: this.fires.map(() => new THREE.Vector3(0, 0, 0)) }, uPool: { value: this.o.pool } },
      vertexShader: 'varying vec2 vXZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vXZ = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uD; uniform float uTime; uniform float uGone; uniform float uDawn; uniform vec3 uF[${this.fires.length}]; uniform float uPool; varying vec2 vXZ;
        void main(){
          float r = length(vXZ), ang = atan(vXZ.y, vXZ.x);
          float wob = sin(ang * 7.0 + uTime * 0.6) * 0.6 + sin(ang * 13.0 - uTime * 0.9) * 0.3;
          float edge = r - (uD + wob);
          float dark = smoothstep(-1.0, 3.0, edge);
          float pool = 0.0;
          for (int i = 0; i < ${this.fires.length}; i++) pool = max(pool, uF[i].z * (1.0 - smoothstep(uPool * 0.55, uPool, distance(vXZ, uF[i].xy))));
          dark *= 1.0 - pool;
          float rim = exp(-edge * edge * 1.2) * (1.0 - pool);
          // (colours in linear light, as the scene is drawn: a little goes a long way on dark ground)
          float warm = pool * 0.03;
          vec3 col = mix(vec3(1.0, 0.42, 0.12), vec3(0.004, 0.008, 0.03), clamp(dark / max(dark + warm, 0.001), 0.0, 1.0)) + vec3(0.35, 0.6, 1.0) * rim * 0.7;
          float a = max(max(dark * 0.8, warm), rim * 0.5) * (1.0 - uGone);
          // the sunrise: a gold light over the ground, strongest toward the far side (the top of the screen)
          float sun = uDawn * (0.07 + 0.11 * smoothstep(30.0, -45.0, vXZ.y)) * (1.0 - smoothstep(46.0, 54.0, r));
          col = mix(col, vec3(1.0, 0.66, 0.3), sun / max(a + sun, 0.001));
          a = a + sun * (1.0 - a);
          gl_FragColor = vec4(col, a);
        }`,
    });
    this.dark = new THREE.Mesh(new THREE.PlaneGeometry(110, 110).rotateX(-Math.PI / 2), this.darkMat);
    this.dark.position.y = 0.06;
    this.dark.renderOrder = -1; // (under the rings and warnings drawn on the floor)
    sc.add(this.dark);
    this.groups.push(this.dark);

    // (the snow is the ice decor's own: models.js decorIce)
    // a golden arrow at the hero's feet toward the fire that is awake, when it is far
    const ag = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.55), new THREE.Vector2(0.32, 0), new THREE.Vector2(0.12, 0.06), new THREE.Vector2(0, -0.05), new THREE.Vector2(-0.12, 0.06), new THREE.Vector2(-0.32, 0)]));
    ag.rotateX(Math.PI / 2);
    this.arrow = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: glow(0xffd27a, 2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.arrow.visible = false;
    sc.add(this.arrow);
    this.groups.push(this.arrow);

    // the night as it is now, for the dawn to turn from
    this.night = {
      bg: new THREE.Color(sc.background), fog: new THREE.Color(sc.fog.color),
      hemiSky: m.hemi.color.clone(), hemiGround: m.hemi.groundColor.clone(), hemiK: m.hemi.intensity,
      sun: m.sun.color.clone(), sunK: m.sun.intensity,
      ground: m.arena && m.arena.ground ? m.arena.ground.material.color.clone() : null,
    };
  }

  dispose() {
    // (the ground's own colour back, in case the arena outlives the stage)
    if (this.night && this.night.ground && this.m.arena && this.m.arena.ground) this.m.arena.ground.material.color.copy(this.night.ground);
    for (const g of this.groups) {
      this.m.scene.remove(g);
      g.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
    }
  }

  // out in the dark: past its edge, and not in the warmth of a fire that burns or is awake (so the
  // circle of the fire being lit is always safe from the cold, wherever the dark has come)
  inDark(x, z) {
    if (this.dawn) return false;
    if (Math.hypot(x, z) < this.D) return false;
    return !this.fires.some((F) => (F.lit || F.awake) && Math.hypot(x - F.x, z - F.z) < this.o.pool * 0.8);
  }

  awakeFire() {
    return this.fires.find((F) => F.awake && !F.lit) || null;
  }

  update(dt) {
    const m = this.m, P = m.player, o = this.o;
    const play = m.phase === 'play';
    // the dark comes on (until the dawn)
    if (play && !this.dawn) this.D = Math.max(o.dMin, this.D - o.shrink(m.t) * dt);
    // the fires wake one at a time
    for (const F of this.fires) {
      if (!F.awake && F.wakeAt != null && m.t >= F.wakeAt && play) {
        F.awake = true;
        m.rings.spawn(F.x, F.z, 5, 0xffb050, 0.8);
        m.app.ui.banner(this.lit ? 'THE NEXT SUN-FIRE WAKES' : 'A SUN-FIRE WAKES', 'Stand in its circle until it burns: it pushes the dark back', 2.2);
        m.app.sfx.play('portal');
      }
    }
    const A = this.awakeFire();
    for (const F of this.fires) F.on = false;
    if (A && play) {
      A.on = !P.dead && Math.hypot(P.x - A.x, P.z - A.z) < o.fireR;
      const need = o.need[this.lit] || o.need[o.need.length - 1];
      A.k = clamp(A.k + (A.on ? dt / need : -dt * 0.04), 0, 1);
      if (A.on) {
        // the night sends its riders at whoever tends a fire, out of the dark's edge
        this.callT -= dt;
        if (this.callT <= 0) {
          this.callT = this.lit >= 3 ? 3 : 3.8;
          const a = Math.atan2(A.z, A.x) + rand(-0.9, 0.9), r = Math.max(this.D + 2, 16);
          const kind = this.lit >= 3 && Math.random() < 0.35 ? 'brute' : 'scaleling';
          for (let i = 0; i < 2 + (this.lit >= 2 ? 1 : 0); i++) m.spawn(kind, Math.cos(a + i * 0.25) * Math.min(r, 34), Math.sin(a + i * 0.25) * Math.min(r, 34));
        }
        if (Math.random() < dt * 14) m.particles.burst(A.x + rand(-2.6, 2.6), 0.3, A.z + rand(-2.6, 2.6), 0xffc060, 2, 0.6, 0.12, 0.9, 6);
      }
      if (A.k >= 1) this.fireLit(A);
    }
    // the cold, out in the dark (its own light damage: no stagger, no shield from foes' hits)
    if (play && !P.dead && this.inDark(P.x, P.z)) {
      this.coldT += dt;
      if (this.coldT >= 0.5) {
        this.coldT -= 0.5;
        const d = m.stats.maxHp * o.cold * 0.5 * m.diff.dmg;
        m.hp -= d;
        m.takenBy['The cold of the long night'] = (m.takenBy['The cold of the long night'] || 0) + d;
        m.lastHit = { by: 'The cold of the long night', dmg: Math.round(d) };
        m.particles.burst(P.x, 1.2, P.z, 0xbfe4ff, 6, 2.5, 0.1, 0.5, 2);
        if (!this.coldSaid) {
          this.coldSaid = true;
          m.app.ui.toast('<b>The cold</b> eats your light out in the dark: get back to the firelight', 3);
        }
        if (m.hp <= 0) {
          m.hp = 0;
          m.lose('The long night froze your light');
        }
      }
    } else this.coldT = 0;
    // the dawn: the dark draws back, the sky warms, and the one who rode the night comes
    if (this.dawn) this.updateDawn(dt);
    // drawing
    const t = m.clock;
    for (const F of this.fires) {
      const live = F.lit ? 1 : F.awake ? 0.45 + F.k * 0.55 : 0.12;
      F.glow += (live - F.glow) * Math.min(1, dt * 4);
      const s = 0.4 + F.glow * 0.9;
      F.heart.scale.setScalar(0.5 + F.glow * 0.7);
      F.flame.scale.set(s * (1 + Math.sin(t * 9 + F.i) * 0.08), s * (1.1 + Math.sin(t * 13 + F.i * 2) * 0.15), s);
      F.flame.visible = F.glow > 0.2;
      F.halo.scale.setScalar(1.6 + F.glow * 3.2);
      F.pillar.visible = F.awake && !F.lit;
      const u = F.circle.material.uniforms;
      u.uK.value = F.k;
      u.uOn.value = F.on ? 1 : 0;
      u.uAwake.value = F.awake && !F.lit ? 1 : 0;
      u.uTime.value = t;
    }
    const U = this.darkMat.uniforms;
    U.uD.value = this.D;
    U.uTime.value = t;
    this.fires.forEach((F, i) => U.uF.value[i].set(F.x, F.z, F.lit ? 1 : F.awake ? 0.85 : 0));
    // the arrow toward the fire that is awake
    const far = A && Math.hypot(A.x - P.x, A.z - P.z);
    this.arrow.visible = !!A && far > 5 && play && !P.dead;
    if (this.arrow.visible) {
      const ang = Math.atan2(A.x - P.x, A.z - P.z);
      this.arrow.position.set(P.x + Math.sin(ang) * 2.4, 0.12, P.z + Math.cos(ang) * 2.4);
      this.arrow.rotation.y = ang;
      this.arrow.scale.setScalar(1 + Math.sin(t * 6) * 0.1);
    }
  }

  fireLit(F) {
    const m = this.m, o = this.o;
    F.lit = true;
    F.k = 1;
    this.lit++;
    this.D = Math.min(o.dMax, this.D + o.push);
    m.particles.burst(F.x, 2, F.z, 0xffd27a, 70, 12, 0.3, 1, 6);
    m.rings.spawn(F.x, F.z, 9, 0xffb050, 0.7);
    m.rings.spawn(0, 0, this.D, 0xffe0a0, 0.6);
    m.blast(F.x, F.z, 7, 0, 60);
    m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.15);
    m.shake = Math.max(m.shake, 0.6);
    m.app.flash(0.3);
    m.app.sfx.play('rare');
    const n = this.fires.length, next = this.fires.find((x) => !x.lit && !x.awake);
    if (next) {
      next.wakeAt = m.t + o.gap;
      m.app.ui.banner(`SUN-FIRE LIT ${this.lit}/${n}`, `The dark draws back · the next fire wakes in ${o.gap} seconds`, 2.2);
    } else this.startDawn();
  }

  startDawn() {
    const m = this.m;
    this.dawn = { t: 0, boss: false };
    m.app.ui.banner('THE SUN RETURNS', 'Dawn breaks over the dome: the longest night is over', 3);
    m.app.flash(0.6);
    m.app.sfx.play('rare');
    // the first light burns through the swarm round the stones
    for (const e of m.enemies.slice()) if (!e.dead && Math.hypot(e.x, e.z) < 26) m.hit(e, 999, 0, 0);
    m.rings.spawn(0, 0, 20, 0xffe0a0, 1);
  }

  updateDawn(dt) {
    const m = this.m, D = this.dawn, N = this.night, sc = m.scene;
    D.t += dt;
    const k = clamp(D.t / 6, 0, 1), e = k * k * (3 - 2 * k);
    this.D = Math.max(this.D, 33 + e * 40);
    this.darkMat.uniforms.uGone.value = e;
    this.darkMat.uniforms.uDawn.value = e;
    if (N.ground) m.arena.ground.material.color.copy(N.ground).lerp(new THREE.Color(...DAWN.ground), e);
    sc.background.copy(N.bg).lerp(new THREE.Color(DAWN.bg), e);
    sc.fog.color.copy(N.fog).lerp(new THREE.Color(DAWN.fog), e);
    m.hemi.color.copy(N.hemiSky).lerp(new THREE.Color(DAWN.hemiSky), e);
    m.hemi.groundColor.copy(N.hemiGround).lerp(new THREE.Color(DAWN.hemiGround), e);
    m.hemi.intensity = N.hemiK + (N.hemiK * DAWN.hemiK - N.hemiK) * e;
    m.sun.color.copy(N.sun).lerp(new THREE.Color(DAWN.sun), e);
    m.sun.intensity = N.sunK + (N.sunK * DAWN.sunK - N.sunK) * e;
    if (!D.boss && D.t >= 4 && m.phase === 'play' && !(m.boss && !m.boss.dead)) {
      D.boss = true;
      m.finalSpawned = true;
      m.spawnBoss(this.o.boss);
    }
  }

  // the balance bot, as a player would: to the fire that is awake and hold its circle (the usual
  // kiting only inside it, or when the hero is low); back into the light when the cold has it
  botSteer(mv) {
    const m = this.m, P = m.player;
    const A = this.awakeFire();
    if (A) {
      const d = Math.hypot(A.x - P.x, A.z - P.z);
      const low = m.hp < m.stats.maxHp * 0.3;
      if (d < this.o.fireR * 0.55 || (low && m.query(P.x, P.z, 1.8).length)) return false;
      mv.x = (A.x - P.x) / d;
      mv.z = (A.z - P.z) / d;
      return true;
    }
    if (this.inDark(P.x, P.z)) {
      const r = Math.hypot(P.x, P.z) || 1;
      mv.x = -P.x / r;
      mv.z = -P.z / r;
      return true;
    }
    return false;
  }

  // (no end of its own: the stage is won when the guardian falls, lost when the hero's light goes out)
  check() {}

  text() {
    if (this.dawn) return this.dawn.boss ? 'FINISH IT   ' + this.m.parText() : 'THE SUN RETURNS';
    return `LIGHT THE SUN-FIRES  ${this.lit}/${this.fires.length}   ${this.m.parText()}`;
  }

  progress() {
    const A = this.awakeFire();
    return { label: `Lit ${this.lit} of ${this.fires.length} sun-fires`, v: clamp((this.lit + (A ? A.k * 0.9 : 0)) / this.fires.length, 0, 1) };
  }

  // a hero who rises again does so in the firelight, the dark pushed back a little
  onRevive() {
    const P = this.m.player;
    this.D = Math.max(this.D, 20);
    const r = Math.hypot(P.x, P.z);
    if (r > this.D - 4) {
      const k = (this.D - 6) / (r || 1);
      P.x *= k;
      P.z *= k;
    }
  }

  tip(won) {
    return won ? 'The dawn came because you tended the fires. Come back next midwinter.' : 'Stand inside a sun-fire\'s circle to light it, and keep to the firelight: the cold only bites out in the dark.';
  }

  recapText() {
    const cold = this.m.lastHit && this.m.lastHit.by === 'The cold of the long night';
    return cold ? `The cold took you out in the dark, with ${this.lit} of ${this.fires.length} sun-fires lit. Keep to the firelight.` : `Your light went out with ${this.lit} of ${this.fires.length} sun-fires lit.`;
  }
}
