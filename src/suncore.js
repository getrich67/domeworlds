// Inside the Central Sun: where the light of the dome is born. A shell of boiling plasma all
// round (granules rising and sinking), a white-hot core, photons streaming out of it on their long
// random walk, loops of plasma arching over the core along the magnetic field, and the Photon
// Gate: the way into the sun's special stage. Drag to look round, zoom in and out; the Leave button goes out.
import * as THREE from 'three';
import { TAU, clamp, damp, glow, wheelFactor, softDot } from './util.js';

const CELLS = `
  vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
  // cells in 3D: the distance to the nearest and the second-nearest moving seed
  vec2 cells(vec3 p, float t){ vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 g = vec3(float(x), float(y), float(z)), o = h3(i + g); o = 0.5 + 0.4 * sin(t + 6.2831 * o);
      float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    return vec2(d1, d2); }`;

export class SunCore {
  constructor(ow) {
    this.ow = ow;
    this.app = ow.app;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a0602);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    this.t = 0;
    this.yaw = 0.4;
    this.pitch = 0.18;
    this.dist = 8;
    this.distT = 26;
    this.yawVel = 0;
    this.pointers = new Map();
    this.raycaster = new THREE.Raycaster();
    this.build();
  }

  build() {
    const sc = this.scene, mobile = this.app.isMobile;
    // the shell: plasma boiling all round, seen from inside
    this.shellMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec3 vD; ${CELLS}
        void main(){
          vec2 c = cells(vD * 7.0, uTime * 0.25);
          float lane = smoothstep(0.0, 0.16, c.y - c.x);
          float gran = (1.0 - c.x * 0.85) * lane;
          vec2 c2 = cells(vD * 19.0 + 3.0, uTime * 0.5);
          float fine = (1.0 - c2.x) * smoothstep(0.0, 0.1, c2.y - c2.x);
          float k = gran * 0.7 + fine * 0.3;
          vec3 col = mix(vec3(0.16, 0.02, 0.0), vec3(0.95, 0.38, 0.06), k) + vec3(1.0, 0.85, 0.55) * pow(k, 5.0) * 0.5;
          gl_FragColor = vec4(col * 0.5, 1.0);
        }`,
    });
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(120, 64, 32), this.shellMat));

    // the core: white-hot, churning, and its glow
    this.coreMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vL; varying vec3 vN; varying vec3 vV; void main(){ vL = normalize(position); vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform float uTime; varying vec3 vL; varying vec3 vN; varying vec3 vV; ${CELLS}
        void main(){
          vec2 c = cells(vL * 5.0, uTime * 0.6);
          float k = (1.0 - c.x) * smoothstep(0.0, 0.2, c.y - c.x);
          float limb = pow(max(dot(normalize(vN), normalize(vV)), 0.0), 0.5);
          vec3 col = mix(vec3(1.0, 0.5, 0.12), vec3(1.0, 0.92, 0.75), k * 0.6 + limb * 0.4) * (1.05 + k * 0.45);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.core = new THREE.Mesh(new THREE.SphereGeometry(3.2, 48, 32), this.coreMat);
    sc.add(this.core);
    this.corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0xff9a40, 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.corona.scale.setScalar(13);
    sc.add(this.corona);

    // photons: born in the core, they wander out in short random steps (each takes many lifetimes
    // to reach the surface), white close in, gold further out
    const N = mobile ? 3500 : 8000, seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const d = new THREE.Vector3().randomDirection();
      seed.set([d.x, d.y, d.z, Math.random()], i * 4);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 120);
    this.photonMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: Math.min(2, devicePixelRatio || 1) } },
      vertexShader: `uniform float uTime; uniform float uPx; attribute vec4 aSeed; varying float vK;
        float hh(float n){ return fract(sin(n) * 43758.5453); }
        void main(){
          float k = fract(aSeed.w + uTime * 0.03);                      // its journey outward
          float step = floor(uTime * 2.0 + aSeed.w * 50.0);
          vec3 jit = vec3(hh(step + aSeed.x * 91.0), hh(step + aSeed.y * 57.0), hh(step + aSeed.z * 33.0)) - 0.5;
          vec3 dir = normalize(aSeed.xyz + jit * 0.35 * (1.0 - k));     // the random walk: jittering outward
          vec3 p = dir * (3.4 + k * k * 48.0);
          vK = k;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.2 + 2.2 * (1.0 - k)) * uPx * (45.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vK;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
          vec3 c = mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.66, 0.25), vK);
          gl_FragColor = vec4(c * a * (0.55 - vK * 0.3), 1.0); }`,
    });
    sc.add(new THREE.Points(pg, this.photonMat));

    // loops of plasma over the core, along the field: light pours along them
    this.loopMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        void main(){ float flow = 0.5 + 0.5 * sin(vUv.x * 36.0 - uTime * 4.0);
          float ends = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.94, 1.0, vUv.x));
          vec3 c = mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.95, 0.75), flow);
          gl_FragColor = vec4(c * 0.9, (0.25 + flow * 0.45) * ends); }`,
    });
    this.loops = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const axis = new THREE.Vector3().randomDirection(), up = new THREE.Vector3().randomDirection().cross(axis).normalize();
      const span = 0.5 + Math.random() * 0.7, h = 2.5 + Math.random() * 4, pts = [];
      for (let k = 0; k <= 20; k++) {
        const u = k / 20, a = (u - 0.5) * span * 2;
        const base = axis.clone().applyAxisAngle(up, a).multiplyScalar(3.3);
        pts.push(base.addScaledVector(base.clone().normalize(), Math.sin(u * Math.PI) * h));
      }
      this.loops.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.12, 6, false), this.loopMat));
    }
    sc.add(this.loops);

    // the Photon Gate: a ring of light floating out from the core, the way into the stage
    this.gate = new THREE.Group();
    this.gate.position.set(0, 9, 0);
    sc.add(this.gate);
    this.gateRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.07, 8, 96), new THREE.MeshBasicMaterial({ color: glow(0xfff2c8, 2.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.gateRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.03, 6, 96), new THREE.MeshBasicMaterial({ color: glow(0x9ff6ff, 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.gateGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0xfff0c0, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.gateGlow.scale.setScalar(6);
    this.gate.add(this.gateRing, this.gateRing2, this.gateGlow);
    this.gatePick = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.gate.add(this.gatePick);
    this.gateLabel = document.createElement('div');
    this.gateLabel.className = 'wlabel inner heart tappable';
    this.gateLabel.innerHTML = '<b>☀ The Photon Storm · special stage</b>';
    this.gateLabel.onpointerdown = (ev) => ev.stopPropagation();
    this.gateLabel.onclick = (ev) => {
      ev.stopPropagation();
      this.touchGate();
    };
    this.ow.labels.appendChild(this.gateLabel);
    this.light = new THREE.PointLight(0xffd8a0, 40, 80, 1.5);
    sc.add(this.light);
  }

  touchGate() {
    this.gateFlash = 1;
    this.app.ui.openSpecial('CS');
    this.app.sfx.play('rare');
  }

  enter() {
    this.app.ui.worldTitle({ name: 'Inside the Central Sun', tag: 'Where the light is born', lore: 'Every photon here wanders for an age before it reaches the surface, and the dome.', open: true, small: true, layer: 5 });
    setTimeout(() => this.ow.heart === this && this.app.ui.openSpecial('CS'), 1400);
  }

  // ---------------------------------------------------------------- input: drag to look round, zoom in and out (the Leave button goes out)
  down(e) {
    if (e.isPrimary) this.pointers.clear();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 });
  }

  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    if (this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const before = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX;
      p.y = e.clientY;
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      if (before > 10 && after > 10) this.zoomBy(before / after);
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    p.moved += Math.abs(dx) + Math.abs(dy);
    this.yaw -= dx * 0.006;
    this.pitch = clamp(this.pitch + dy * 0.004, -1.2, 1.35);
    this.yawVel = -dx * 0.3;
  }

  up(e) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (p && p.moved < 8 && !this.pointers.size) {
      const rect = this.app.canvas.getBoundingClientRect();
      this.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), this.camera);
      if (this.raycaster.intersectObject(this.gatePick, false)[0]) this.touchGate();
    }
  }

  wheel(e) {
    this.zoomBy(wheelFactor(e));
  }

  zoomBy(f) {
    this.distT *= f;
    // zoomed out to the edge, the Sun stays (a wheel spun a little too far used to throw the player
    // out, as the world maps once did): the way out is the Leave button, and a note shows it
    if (this.distT > 52 * 1.02 && f > 1) this.app.ui.nudgeLeave();
    this.distT = clamp(this.distT, 9, 52);
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 66 : 55;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    this.shellMat.uniforms.uTime.value = t;
    this.coreMat.uniforms.uTime.value = t;
    this.photonMat.uniforms.uTime.value = t;
    this.loopMat.uniforms.uTime.value = t;
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.1);
    this.core.scale.setScalar(1 + pulse * 0.04);
    this.corona.scale.setScalar(12 + pulse * 2);
    this.light.intensity = 36 + pulse * 10;
    this.loops.rotation.y = t * 0.03;
    // the gate breathes, turns, flares when touched
    this.gateFlash = Math.max(0, (this.gateFlash || 0) - dt * 2);
    this.gate.position.y = 9 + Math.sin(t * 0.8) * 0.3;
    this.gateRing.rotation.set(Math.PI / 2 + Math.sin(t * 0.5) * 0.4, 0, t * 0.6);
    this.gateRing2.rotation.set(t * 0.4, t * 0.3, 0);
    this.gateGlow.scale.setScalar(6 + pulse + this.gateFlash * 5);
    if (this.camera.matrixWorldInverse) {
      const v = this.gate.position.clone().add(new THREE.Vector3(0, 2.6, 0)).project(this.camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      this.gateLabel.style.display = vis ? 'block' : 'none';
      if (vis) this.gateLabel.style.transform = `translate(${(v.x * 0.5 + 0.5) * (this.ow.vw || innerWidth)}px, ${(-v.y * 0.5 + 0.5) * (this.ow.vh || innerHeight)}px) translate(-50%, -100%)`;
    }
    if (!this.pointers.size) {
      this.yawVel = damp(this.yawVel, 0, 2, dt);
      this.yaw += dt * (0.05 + this.yawVel * 0.02);
    }
    this.dist = damp(this.dist, this.distT, 1.6, dt);
    const cam = this.camera, cp = Math.cos(this.pitch) * this.dist;
    cam.position.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch) * this.dist + 2, Math.cos(this.yaw) * cp);
    cam.lookAt(0, 2.5, 0);
  }

  dispose() {
    if (this.gateLabel) this.gateLabel.remove();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map && !o.isSprite) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}
