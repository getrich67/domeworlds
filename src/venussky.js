// Venus' sky (data.js: VSN): the trial in its one great sun, behind its golden clouds. It plays as a
// stage (weapons, the swarm, level-ups) with a twist asked every frame (mission.js: this.twist).
//  - The Veiled Sun: the heat builds wherever its light falls on the hero; the shade of the clouds
//    drifting across the floor cools it (they drift from east to west: Venus turns backwards). Too hot,
//    and it burns. Veil moths nest in the shade, so the cool places are never quite safe. Every so often
//    the veil parts: no shade at all, the heat builds faster, and the swarm is dazzled (slower). Kill
//    enough of it then for a SUNBREAK.
import * as THREE from 'three';
import { TAU, clamp, rand, lerp, damp, glow, softDot, part, mergeParts } from './util.js';

const GOLD = 0xffd27a, HAZE = 0xffe6b0, HOT = 0xff5a2a;
const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 3, rs = 8) => new THREE.CapsuleGeometry(r, l, cs, rs),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
};

// ---------------------------------------------------------------- foes
// a veil moth: a dark body, two pairs of wide wings of golden haze with a glowing ring on each, amber eyes
export function vmothGeo() {
  const body = mergeParts([
    part(G.cap(0.12, 0.5, 3, 8), 0x4a3418, [0, 0.95, 0], [Math.PI / 2, 0, 0]),
    ...[-1, 1].map((s) => part(G.sphere(0.5, 10, 6), 0xc4a468, [s * 0.48, 1.0, 0.05], [0, 0, s * 0.35], [1, 0.12, 0.7])),
    ...[-1, 1].map((s) => part(G.sphere(0.3, 8, 6), 0xa08450, [s * 0.36, 0.92, -0.36], [0, 0, s * 0.5], [1, 0.12, 0.7])),
  ]);
  const glowGeo = mergeParts([
    ...[-1, 1].map((s) => part(G.sphere(0.05, 6, 5), glow(0xffc070, 2.8), [s * 0.06, 1.0, 0.3])),
    ...[-1, 1].map((s) => part(G.torus(0.2, 0.025, 4, 16), glow(GOLD, 1.8), [s * 0.52, 1.06, 0.05], [Math.PI / 2, 0, 0])),
  ]);
  return { body, glow: glowGeo };
}

const sprite = (col, op, size) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
};
function drop(scene, g) {
  scene.remove(g);
  g.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
}

export function makeVenusTwist(m) {
  return m.def.twist === 'veiled' ? new Veiled(m) : null;
}

// ================================================================ The Veiled Sun
// HEAT_UP: how fast the heat builds in the light (full in about 22 s); HEAT_COOL: how fast the shade
// cools it; the veil parts every PART_EVERY seconds for PART_T
const HEAT_UP = 0.045, HEAT_COOL = 0.3, SHADE_R = 6, PART_EVERY = [22, 28], PART_T = 5, DRIFT = 1.5;
class Veiled {
  constructor(m) {
    this.m = m;
    this.heat = 0;
    this.burnT = 0;
    this.partIn = 20;
    this.partT = 0;
    this.mothT = 7;
    this.sunKills = 0;
    this.foe0 = m.foeSpeed;
    this.hemi0 = m.hemi.intensity;
    const g = (this.g = new THREE.Group());
    m.scene.add(g);
    // the sun's great disc far overhead, a lamp behind silk
    this.sky = sprite(new THREE.Color(HAZE), 0.45, 170);
    this.sky.position.set(0, 60, -120);
    g.add(this.sky);
    // the clouds' shade: soft dark pools drifting across the floor
    this.shadeU = { uA: { value: 1 }, uT: { value: 0 } };
    this.shadeMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.shadeU,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uA; uniform float uT; varying vec2 vP;
        void main(){ float r = length(vP) / ${SHADE_R.toFixed(1)}; float e = 1.0 + 0.07 * sin(atan(vP.y, vP.x) * 5.0 + uT * 0.7);
          float a = (1.0 - smoothstep(0.62 * e, 1.0 * e, r)) * 0.58 * uA;
          gl_FragColor = vec4(0.05, 0.035, 0.07, a); }`,
    });
    this.shades = [];
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(SHADE_R * 1.1, 40).rotateX(-Math.PI / 2), this.shadeMat);
      const x = -30 + i * 17 + rand(-3, 3), z = rand(-24, 24);
      mesh.position.set(x, 0.05, z);
      mesh.renderOrder = 1;
      g.add(mesh);
      this.shades.push({ mesh, x, z, sp: DRIFT * rand(0.8, 1.2) });
    }
    // the heat on the hero: a ring under them, gold turning red as it builds
    this.ringMat = new THREE.MeshBasicMaterial({ color: glow(GOLD, 1.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.55, 48).rotateX(-Math.PI / 2), this.ringMat);
    this.ring.position.y = 0.07;
    g.add(this.ring);
    this._c = new THREE.Color();
    m.app.ui.banner('THE VEILED SUN', 'Its heat never lets go · keep to the clouds\' shade', 3, true);
  }

  inShade(x, z) {
    for (const S of this.shades) if ((S.x - x) ** 2 + (S.z - z) ** 2 < (SHADE_R * 0.82) ** 2) return S;
    return null;
  }

  update(dt) {
    const m = this.m, P = m.player, play = m.phase === 'play' && !P.dead;
    this.shadeU.uT.value = m.clock;
    // the shade drifts west, and comes round again from the east
    for (const S of this.shades) {
      S.x -= S.sp * dt;
      if (S.x < -36) {
        S.x = 36;
        S.z = rand(-24, 24);
      }
      S.mesh.position.set(S.x, 0.05, S.z);
    }
    // the veil parts now and then: no shade, the heat builds faster, the swarm is dazzled
    if (this.partT > 0) {
      this.partT -= dt;
      if (this.partT <= 0) this.endPart();
    } else if (m.phase === 'play') {
      this.partIn -= dt;
      if (this.partIn <= 0) {
        this.partIn = rand(PART_EVERY[0], PART_EVERY[1]);
        this.partT = PART_T;
        this.sunKills = 0;
        m.app.ui.banner('THE VEIL PARTS', 'No shade · the swarm is dazzled: strike now', 1.8);
        m.app.sfx.play('flash');
        m.app.flash(0.25);
      }
    }
    const k = this.partT > 0 ? Math.min(1, this.partT * 2, (PART_T - this.partT) * 2) : 0;
    this.shadeU.uA.value = 1 - k;
    m.foeSpeed = this.foe0 * (1 - 0.4 * k);
    m.hemi.intensity = this.hemi0 * (1 + 0.45 * k);
    this.sky.material.opacity = 0.45 + 0.4 * k;
    // the heat: it builds in the light (faster with the veil parted), the shade cools it
    const shade = k < 0.5 && this.inShade(P.x, P.z);
    if (play) {
      if (shade) this.heat = Math.max(0, this.heat - HEAT_COOL * dt);
      else this.heat = Math.min(1, this.heat + HEAT_UP * (k > 0 ? 1.7 : 1) * dt);
      if (this.heat > 0.7 && !this.warned) {
        this.warned = true;
        m.app.ui.banner('THE HEAT BUILDS', 'Into the clouds\' shade to cool', 1.6);
      }
      if (this.heat < 0.3) this.warned = false;
      if (this.heat >= 1) {
        this.burnT -= dt;
        if (this.burnT <= 0) {
          this.burnT = 0.6;
          m.damagePlayer(m.stats.maxHp * 0.025, 'The heat of the veiled sun');
          m.particles.burst(P.x, 1.2, P.z, HOT, 6, 2, 0.1, 0.4, 2);
        }
      }
    }
    this.ring.position.x = P.x;
    this.ring.position.z = P.z;
    this.ringMat.opacity = damp(this.ringMat.opacity, play ? 0.15 + this.heat * 0.75 : 0, 6, dt);
    this.ringMat.color.copy(this._c.set(GOLD).lerp(new THREE.Color(HOT), this.heat).multiplyScalar(1.6 + (this.heat >= 1 ? Math.sin(m.clock * 14) * 0.6 : 0)));
    // the veil moths nest in the shade: every so often a few rise out of it
    if (play && k === 0) {
      this.mothT -= dt;
      if (this.mothT <= 0) {
        this.mothT = rand(7, 10);
        const S = this.shades[Math.floor(Math.random() * this.shades.length)];
        if (Math.abs(S.x) < 30) {
          for (let i = 0; i < 2; i++) {
            const a = rand(0, TAU), r = rand(0, SHADE_R * 0.6);
            m.spawn('vmoth', S.x + Math.cos(a) * r, S.z + Math.sin(a) * r);
          }
          m.particles.burst(S.x, 0.8, S.z, GOLD, 14, 3, 0.14, 0.6, 1);
        }
      }
    }
  }

  // the veil closes again: a SUNBREAK for a swarm cut down while it was dazzled
  endPart() {
    const m = this.m, P = m.player, n = this.sunKills;
    if (n < 6 || m.phase !== 'play' || P.dead) return;
    m.crystalsGot += Math.min(8, Math.round(n / 3));
    m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.06);
    m.app.ui.multikill(`SUNBREAK ×${n}`, null, 1.3);
    m.rings.spawn(P.x, P.z, 6, GOLD, 0.5);
    m.particles.burst(P.x, 1.4, P.z, GOLD, 30, 7, 0.14, 0.6, 2);
    m.app.sfx.play('rare');
  }

  onKill() {
    if (this.partT > 0) this.sunKills++;
  }

  // the balance bot: too hot out in the light, to the nearest shade (the usual steering otherwise)
  botSteer(mv) {
    const P = this.m.player;
    if (this.heat < 0.55 || this.partT > 0 || this.inShade(P.x, P.z)) return false;
    let best = null, bd = Infinity;
    for (const S of this.shades) {
      if (Math.abs(S.x) > 32) continue;
      const d = (S.x - P.x) ** 2 + (S.z - P.z) ** 2;
      if (d < bd) {
        bd = d;
        best = S;
      }
    }
    if (!best) return false;
    const dx = best.x - 1.5 - P.x, dz = best.z - P.z, l = Math.hypot(dx, dz) || 1;
    mv.x = dx / l;
    mv.z = dz / l;
    return true;
  }

  dispose() {
    const m = this.m;
    m.foeSpeed = this.foe0;
    m.hemi.intensity = this.hemi0;
    drop(m.scene, this.g);
  }
}
