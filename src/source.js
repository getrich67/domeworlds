// The Source: where every world comes from, outside this universe. The last stage of the journey
// is not a battle: your light rises out of Sol and goes home. Every world's thread of light flows
// into the Source, a few words appear, and the journey ends with what you did on the way.
import * as THREE from 'three';
import { TAU, clamp, damp, glow, disposeTree } from './util.js';
import { WORLDS } from './data.js';
import { heartbeat } from './solheart.js';

const LINES = [
  [3.0, 'Every world was a lesson.'],
  [7.5, 'Every battle, a way to remember.'],
  [12.0, 'You were never lost.'],
  [16.5, 'Welcome home.'],
];
const END = 21; // seconds until the end card

// The prologue: the same place at the start of the story. The Source breathes out the worlds,
// some of them forget the light, and the starseeds leave home to be born on them: yours to Earth.
const PRO_LINES = [
  [1.2, 'Before the stars, there was only the Source.'],
  [5.8, 'It breathed out, and every breath became a world.'],
  [10.4, 'Some worlds forgot the light.'],
  [15.0, 'So the starseeds chose to be born.'],
  [19.6, 'Wake, lightworker.'],
];
const PRO_END = 24;
const FORGOT = ['earth', 'mars', 'maldek', 'draco', 'moon'];
const ease = (k) => k * k * (3 - 2 * k);
function glowTexture() {
  const S = 128, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(cv);
}

export class SourceRealm {
  constructor(ow, noise, { preview, prologue = false }) {
    this.ow = ow;
    this.app = ow.app;
    this.noise = noise;
    this.preview = preview;
    this.prologue = prologue;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);
    this.t = 0;
    this.shown = 0;
    this.ended = false;
    this.tex = glowTexture();
    this.build();
  }

  sprite(col, k, size, pos, parent = this.scene) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: glow(col, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size);
    s.position.copy(pos);
    parent.add(s);
    return s;
  }

  build() {
    const sc = this.scene, O = new THREE.Vector3();

    // the space outside the universe: deep violet veils
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec3 vD; ${this.noise}
        void main(){
          vec3 c = mix(vec3(0.04, 0.02, 0.09), vec3(0.16, 0.1, 0.26), vD.y * 0.5 + 0.5);
          float n = fb(vD * 2.6 + vec3(0.0, uTime * 0.015, uTime * 0.01));
          c += vec3(0.55, 0.38, 0.75) * smoothstep(0.55, 0.85, n) * 0.22 + vec3(0.9, 0.7, 0.45) * smoothstep(0.7, 0.95, n) * 0.12;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), this.skyMat));

    // the Source itself: a sun of white-gold light inside turning shells of sacred geometry
    this.coreMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uBeat: { value: 0 } },
      vertexShader: 'varying vec3 vL; void main(){ vL = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform float uBeat; varying vec3 vL; ${this.noise}
        void main(){
          float n = fb(vL * 3.0 + vec3(0.0, uTime * 0.15, uTime * 0.1));
          gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.6), vec3(1.0), n) * (2.3 + uBeat * 0.8), 1.0);
        }`,
    });
    this.core = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 32), this.coreMat);
    sc.add(this.core);
    this.corona = this.sprite(0xffe6b0, 1.2, 70, O);
    this.corona2 = this.sprite(0xc9a8ff, 0.5, 170, O);
    const edge = (geo, col, op) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: glow(col, 1.4), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.shell1 = edge(new THREE.IcosahedronGeometry(16, 0), 0xffe6b0, 0.6);
    this.shell2 = edge(new THREE.DodecahedronGeometry(24, 0), 0xd9c8ff, 0.4);
    this.shell3 = edge(new THREE.OctahedronGeometry(32, 0), 0x9ff0ff, 0.25);
    sc.add(this.shell1, this.shell2, this.shell3);

    // every world, a point of its own colour, with a thread of light running home to the Source
    this.worlds = new THREE.Group();
    sc.add(this.worlds);
    this.threads = [];
    this.wm = []; // each world's lights, to dim and wake in the prologue
    const orbGeo = new THREE.SphereGeometry(0.9, 16, 12);
    WORLDS.forEach((w, i) => {
      const a = (i / WORLDS.length) * TAU, rr = 50 + (i % 4) * 13, y = ((i * 37) % 54) - 24;
      const p = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
      const orb = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: glow(w.color, 2) }));
      orb.position.copy(p);
      this.worlds.add(orb);
      const spr = this.sprite(w.color, 1, 7, p, this.worlds);
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(w.color).lerp(new THREE.Color(0xffffff), 0.3) }, uO: { value: i * 0.71 }, uK: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uO; uniform float uK; varying vec2 vUv;
          void main(){
            float pulse = smoothstep(0.8, 1.0, sin(vUv.x * 28.0 - uTime * 3.0 + uO * 7.0));
            float fade = smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
            gl_FragColor = vec4(uC * (0.3 + pulse * 1.5) * fade * uK, 1.0);
          }`,
      });
      const mid = p.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 10, 0));
      this.worlds.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, mid, O.clone()), 48, 0.13, 5, false), mat));
      this.threads.push(mat);
      // the road out from the Source to this world (the thread, the other way round)
      this.wm.push({ id: w.id, p, mesh: orb, out: new THREE.QuadraticBezierCurve3(O.clone(), mid, p), orb: orb.material, spr: spr.material, col: orb.material.color.clone(), scol: spr.material.color.clone(), thread: mat, forgot: FORGOT.includes(w.id) });
    });

    // light rising everywhere, like snow falling upward
    const N = this.app.isMobile ? 900 : 1800, sd = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) sd.set([(Math.random() - 0.5) * 300, Math.random() * 240, (Math.random() - 0.5) * 300, 0.4 + Math.random()], i * 4);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    pg.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4));
    pg.boundingSphere = new THREE.Sphere(O.clone(), 400);
    this.riseMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: Math.min(2, devicePixelRatio || 1) } },
      vertexShader: `uniform float uTime; uniform float uPx; attribute vec4 aSeed;
        void main(){
          vec3 p = vec3(aSeed.x, mod(aSeed.y + uTime * 4.0 * aSeed.w, 240.0) - 120.0, aSeed.z);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.2 + aSeed.w * 1.6) * uPx * (90.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: 'void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * smoothstep(0.5, 0.0, d) * 0.8, 1.0); }',
    });
    sc.add(new THREE.Points(pg, this.riseMat));

    // your own light, on its way home
    this.soul = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 16), new THREE.MeshBasicMaterial({ color: glow(0xd8f6ff, 3) }));
    this.sprite(0xbfefff, 1.4, 7, O, this.soul);
    sc.add(this.soul);
    this.path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(14, -38, 175), new THREE.Vector3(-28, -12, 118), new THREE.Vector3(18, 6, 66), new THREE.Vector3(-4, 3, 30), new THREE.Vector3(0, 0, 12),
    ]);
    if (this.prologue) this.buildPrologue();
  }

  // the prologue's own pieces: the starseeds, small lights that leave the Source for the worlds
  // that forgot, and your own light among them, on its way to Earth
  buildPrologue() {
    this.worlds.add(this.soul); // (it rides the worlds' slow turn)
    this.soul.visible = false;
    this.soul.scale.setScalar(0.7);
    this.earth = this.wm.find((W) => W.id === 'earth');
    this.earth.wakeAt = 21.2; // your light reaches it
    // up close Earth must read as a world, not a blue disc: seas and lands, the side facing the
    // Source lit, a thin blue air at the rim (its glow kept small)
    const E = this.earth;
    this.earthMat = new THREE.ShaderMaterial({
      uniforms: { uK: { value: 1 }, uTime: { value: 0 }, uSun: { value: E.p.clone().negate().normalize() } },
      vertexShader: 'varying vec3 vN; varying vec3 vL; varying vec3 vV; void main(){ vL = normalize(position); vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uK; uniform float uTime; uniform vec3 uSun; varying vec3 vN; varying vec3 vL; varying vec3 vV; ${this.noise}
        void main(){
          // the lands turn slowly under the light (the light stays where the Source is)
          float a = uTime * 0.12;
          vec3 q = vec3(cos(a) * vL.x - sin(a) * vL.z, vL.y, sin(a) * vL.x + cos(a) * vL.z);
          float n = fb(q * 1.6) * 0.78 + fb(q * 5.5) * 0.22;
          vec3 sea = mix(vec3(0.03, 0.16, 0.46), vec3(0.07, 0.32, 0.66), smoothstep(0.3, 0.5, n));
          vec3 land = mix(vec3(0.16, 0.42, 0.2), vec3(0.5, 0.44, 0.28), smoothstep(0.6, 0.72, n));
          vec3 c = mix(sea, land, smoothstep(0.5, 0.53, n));
          c = mix(c, vec3(0.8, 0.86, 0.92), smoothstep(0.92, 0.985, abs(vL.y))); // small ice caps
          float cl = smoothstep(0.55, 0.78, fb(q * 3.2 + vec3(7.0, 3.0, uTime * 0.03)));
          c = mix(c, vec3(1.0), cl * 0.6); // clouds
          float nv = max(0.0, dot(vN, vV));
          float day = 0.22 + 0.78 * smoothstep(-0.25, 0.55, dot(vL, uSun));
          float rim = pow(max(0.0, 1.0 - nv), 3.0);
          // (the very edge melts into the air around it, so the outline is soft, not stepped)
          gl_FragColor = vec4((c * day * 1.45 + vec3(0.3, 0.6, 1.0) * rim * 0.9) * uK, 1.0);
        }`,
    });
    E.mesh.geometry = new THREE.SphereGeometry(0.9, 64, 40);
    E.mesh.material = this.earthMat;
    // the air: a soft blue glow just round the edge, fading out to nothing
    this.airMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      uniforms: { uK: { value: 1 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uK; varying vec3 vN; varying vec3 vV;
        void main(){
          float k = pow(smoothstep(0.0, 0.85, -dot(vN, vV)), 3.2);
          gl_FragColor = vec4(vec3(0.32, 0.64, 1.0) * k * 0.9 * uK, 1.0);
        }`,
    });
    E.mesh.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 32), this.airMat));
    E.spr.color.multiplyScalar(0.4);
    E.scol.multiplyScalar(0.4);
    const dim = this.wm.filter((W) => W.forgot && W !== this.earth);
    this.seeds = [];
    for (let j = 0; j < 16; j++) {
      const W = dim[j % dim.length], s = this.sprite(0xfff2d0, 1.6, 2.6, new THREE.Vector3(), this.worlds);
      s.visible = false;
      const seed = { s, W, t0: 15.2 + j * 0.28 + Math.random() * 0.4, dur: 4.6 + Math.random() * 1.6 };
      W.wakeAt = Math.max(W.wakeAt || 0, seed.t0 + seed.dur);
      this.seeds.push(seed);
    }
    this.v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  }

  updatePrologue() {
    const t = this.t, ui = this.app.ui, cam = this.camera, [a, b, c, d] = this.v;
    while (this.shown < PRO_LINES.length && t >= PRO_LINES[this.shown][0]) ui.sourceLine(PRO_LINES[this.shown++][1]);
    // the breath: the worlds spread out of the Source on one long breath, and it swells as it breathes
    const kb = clamp((t - 5.4) / 4.4, 0, 1);
    this.worlds.visible = t > 5.3;
    this.worlds.scale.setScalar(Math.max(0.001, 1 - Math.pow(1 - kb, 3)));
    this.core.scale.multiplyScalar(1 + Math.exp(-Math.pow((t - 5.9) / 0.7, 2)) * 0.4);
    // the forgetting: some worlds grow dim, their threads almost dark; they wake a little when
    // the starseeds reach them
    const kf = ease(clamp((t - 10.4) / 2.6, 0, 1));
    this.earthMat.uniforms.uTime.value = t;
    for (const W of this.wm) {
      if (!W.forgot) continue;
      const kw = ease(clamp((t - W.wakeAt) / 1.4, 0, 1)), k = 1 - 0.85 * kf * (1 - kw * 0.8);
      W.thread.uniforms.uK.value = k;
      if (W === this.earth) this.earthMat.uniforms.uK.value = this.airMat.uniforms.uK.value = 0.35 + k * 0.65;
      else W.orb.color.copy(W.col).multiplyScalar(k);
      W.spr.color.copy(W.scol).multiplyScalar(k * (1 + kw * 0.6));
    }
    for (const S of this.seeds) {
      const k = (t - S.t0) / S.dur;
      S.s.visible = k > 0 && k < 1;
      if (S.s.visible) S.s.position.copy(S.W.out.getPointAt(ease(k) * 0.97));
    }
    // your light: out along Earth's thread, the camera close behind it
    const ks = ease(clamp((t - 14.8) / 6.4, 0, 1)) * 0.97, E = this.earth;
    this.soul.visible = t > 14.8;
    this.soul.position.copy(E.out.getPointAt(ks));
    this.worlds.updateMatrixWorld();
    const ko = ease(clamp((t - 4.5) / 6.5, 0, 1)), ang = 0.6 + t * 0.05, dist = 72 + ko * 83;
    a.set(Math.sin(ang) * dist, 8 + ko * 34, Math.cos(ang) * dist); // the slow orbit round the Source
    b.set(0, 9 + ko * 10, 0); // (looking a little above it: the Source sits low, under the words)
    // your light's flight, seen from the side: the Source on one hand, Earth on the other, the
    // camera turning to follow it; then in to Earth as it arrives
    this.soul.getWorldPosition(c);
    this.worlds.localToWorld(d.copy(E.p)); // Earth, where it is now
    const side = this.side || (this.side = new THREE.Vector3());
    side.set(-d.z, 0, d.x).normalize();
    const bl = ease(clamp((t - 14.8) / 2.4, 0, 1)), kp = ease(clamp((t - 20.0) / 3.4, 0, 1));
    const wide = this.wide || (this.wide = new THREE.Vector3()), near = this.near || (this.near = new THREE.Vector3());
    wide.copy(d).multiplyScalar(0.5).addScaledVector(side, 62).y += 20;
    near.copy(d).multiplyScalar(0.84).addScaledVector(side, 7).y += 4;
    a.lerp(wide.lerp(near, kp), bl);
    b.lerp(c.lerp(d, 0.25 + kp * 0.75), bl);
    // Earth grows into view as your light comes near
    E.mesh.scale.setScalar(1 + ease(clamp((t - 16) / 5, 0, 1)) * 1.6);
    cam.position.copy(a);
    cam.lookAt(b);
    // into the light, and out onto the worlds
    ui.sourceWhite(clamp((t - (PRO_END - 2.2)) / 2.2, 0, 1));
    if (t >= PRO_END) this.finish();
  }

  finish() {
    if (this.ended) return;
    this.ended = true;
    this.app.save.prologue = true;
    this.app.saveNow();
    this.ow.exitPrologue();
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 68 : 55;
    this.camera.updateProjectionMatrix();
  }

  // jump to the end card
  skip() {
    if (this.prologue) return this.finish();
    if (this.ended) return;
    this.t = END;
    this.shown = LINES.length;
  }

  update(dt) {
    this.t += dt;
    const t = this.t, b = heartbeat(t), ui = this.app.ui;
    this.skyMat.uniforms.uTime.value = t;
    this.coreMat.uniforms.uTime.value = t;
    this.coreMat.uniforms.uBeat.value = b;
    this.riseMat.uniforms.uTime.value = t;
    for (const m of this.threads) m.uniforms.uTime.value = t;
    this.core.scale.setScalar(1 + b * 0.05);
    this.corona.scale.setScalar(70 + b * 10);
    this.shell1.rotation.y += dt * 0.12;
    this.shell1.rotation.x += dt * 0.05;
    this.shell2.rotation.y -= dt * 0.08;
    this.shell2.rotation.z += dt * 0.04;
    this.shell3.rotation.x -= dt * 0.03;
    this.worlds.rotation.y += dt * 0.03;
    if (this.prologue) {
      if (!this.ended) this.updatePrologue();
      return;
    }

    // the words, one by one
    while (this.shown < LINES.length && t >= LINES[this.shown][0]) ui.sourceLine(LINES[this.shown++][1]);

    // your light glides home; the camera follows it in
    const cam = this.camera, k = clamp(t / (END - 1.5), 0, 1), e = k * k * (3 - 2 * k);
    if (!this.ended) {
      const p = this.path.getPointAt(e), tan = this.path.getTangentAt(e);
      this.soul.position.copy(p);
      this.soul.visible = true;
      cam.position.copy(p).addScaledVector(tan, -14).add(new THREE.Vector3(0, 4.5 - e * 2, 0));
      cam.lookAt(p.clone().lerp(new THREE.Vector3(), 0.45));
      // light fills everything as you reach it
      ui.sourceWhite(clamp((t - (END - 3)) / 3, 0, 1));
      if (t >= END) {
        this.ended = true;
        this.soul.visible = false;
        this.endT = t;
        if (!this.preview) {
          this.app.save.homecoming = true;
          this.app.saveNow();
        }
        ui.sourceEnd(this.stats(), {
          again: () => this.restart(),
          back: () => this.ow.exitSource(),
        });
      }
    } else {
      // after: the Source, slowly circled, as the light fades back
      const a = (t - this.endT) * 0.05 + 0.4;
      cam.position.set(Math.sin(a) * 92, 22, Math.cos(a) * 92);
      cam.lookAt(0, 0, 0);
      ui.sourceWhite(clamp(1 - (t - this.endT) / 2.2, 0, 1));
    }
  }

  restart() {
    this.t = 0;
    this.shown = 0;
    this.ended = false;
    this.app.ui.sourceUI(true);
  }

  stats() {
    const S = this.app.save, ids = Object.keys(S.stars);
    const stars = ids.reduce((n, id) => n + (S.stars[id] || 0), 0);
    return { preview: this.preview, stars, crystals: S.crystals, domes: S.landed.length, runs: S.runs };
  }

  // (its own shaders are kept, as disposeTree keeps them: disposed, the next visit to the Source, a Fly out or a
  // new map's prologue, built all three again)
  dispose() {
    disposeTree(this.scene);
    this.tex.dispose();
  }
}
