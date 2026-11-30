// The Source: where every world comes from, outside this universe. The last stage of the journey
// is not a battle: your light rises out of Sol and goes home. Every world's thread of light flows
// into the Source, a few words appear, and the journey ends with what you did on the way.
import * as THREE from 'three';
import { TAU, clamp, damp, glow } from './util.js';
import { WORLDS } from './data.js';
import { heartbeat } from './solheart.js';

const LINES = [
  [3.0, 'Every world was a lesson.'],
  [7.5, 'Every battle, a way to remember.'],
  [12.0, 'You were never lost.'],
  [16.5, 'Welcome home.'],
];
const END = 21; // seconds until the end card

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
  constructor(ow, noise, { preview }) {
    this.ow = ow;
    this.app = ow.app;
    this.noise = noise;
    this.preview = preview;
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
    const orbGeo = new THREE.SphereGeometry(0.9, 16, 12);
    WORLDS.forEach((w, i) => {
      const a = (i / WORLDS.length) * TAU, rr = 50 + (i % 4) * 13, y = ((i * 37) % 54) - 24;
      const p = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
      const orb = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: glow(w.color, 2) }));
      orb.position.copy(p);
      this.worlds.add(orb);
      this.sprite(w.color, 1, 7, p, this.worlds);
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(w.color).lerp(new THREE.Color(0xffffff), 0.3) }, uO: { value: i * 0.71 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uO; varying vec2 vUv;
          void main(){
            float pulse = smoothstep(0.8, 1.0, sin(vUv.x * 28.0 - uTime * 3.0 + uO * 7.0));
            float fade = smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
            gl_FragColor = vec4(uC * (0.3 + pulse * 1.5) * fade, 1.0);
          }`,
      });
      const mid = p.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 10, 0));
      this.worlds.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, mid, O.clone()), 48, 0.13, 5, false), mat));
      this.threads.push(mat);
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
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 68 : 55;
    this.camera.updateProjectionMatrix();
  }

  // jump to the end card
  skip() {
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

  dispose() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    this.tex.dispose();
  }
}
