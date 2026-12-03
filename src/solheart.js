// The Heart of Sol: what you find inside the black sun. The life force of every dome is shown
// as a living torus of light: it rises through the centre, pours out over the top, falls round
// the outside and is drawn back in at the bottom, over and over, round a radiant heart that
// beats. Streams carry it out to every dome. Drag to look round, zoom in and out; the Leave button goes out.
import * as THREE from 'three';
import { TAU, clamp, damp, glow, wheelFactor } from './util.js';

// a heartbeat: a strong beat and a softer one after it, about 55 times a minute
export function heartbeat(t) {
  const p = (t % 1.1) / 1.1;
  return Math.exp(-((p * 1.1 * 11) ** 2)) + 0.6 * Math.exp(-(((p - 0.22) * 1.1 * 11) ** 2));
}

const DOME_COLS = [0xff5a2a, 0xb08aff, 0xffd27a, 0x8fd07a, 0x6fd8ff, 0x6fe7ff];

function flowerTexture() {
  // the flower of life: nineteen circles, drawn in gold
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d'), r = S / 10, c = S / 2;
  x.strokeStyle = 'rgba(255, 220, 150, 0.9)';
  x.lineWidth = 2;
  const centres = [[0, 0]];
  for (let ring = 1; ring <= 2; ring++) {
    for (let i = 0; i < 6 * ring; i++) {
      const k = Math.floor(i / ring), f = (i % ring) / ring;
      const a1 = (k / 6) * TAU, a2 = ((k + 1) / 6) * TAU;
      const p1 = [Math.cos(a1) * ring, Math.sin(a1) * ring], p2 = [Math.cos(a2) * ring, Math.sin(a2) * ring];
      centres.push([p1[0] + (p2[0] - p1[0]) * f, p1[1] + (p2[1] - p1[1]) * f]);
    }
  }
  for (const [u, v] of centres) {
    x.beginPath();
    x.arc(c + u * r, c + v * r, r, 0, TAU);
    x.stroke();
  }
  x.beginPath();
  x.arc(c, c, r * 3, 0, TAU);
  x.lineWidth = 3;
  x.stroke();
  return new THREE.CanvasTexture(cv);
}

function softGlow() {
  const S = 128, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(cv);
}

export class SolHeart {
  constructor(ow, noise) {
    this.ow = ow;
    this.app = ow.app;
    this.noise = noise;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050208);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
    this.t = 0;
    this.yaw = 0.6;
    this.pitch = 0.32;
    this.dist = 6; // start inside the light, then pull back to see it all
    this.distT = 24;
    this.yawVel = 0;
    this.pointers = new Map();
    this.open = ow.journey().done;
    this.build();
  }

  build() {
    const sc = this.scene, mobile = this.app.isMobile;
    this.glowTex = softGlow();

    // the life force: particles flowing round a torus that passes through its own centre
    const N = mobile ? 6000 : 14000;
    const seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      seed[i * 4] = Math.random();
      seed[i * 4 + 1] = Math.random() * TAU;
      seed[i * 4 + 2] = 0.55 + Math.random() * 0.6;
      seed[i * 4 + 3] = 0.5 + Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
    this.flowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uBeat: { value: 0 }, uPx: { value: Math.min(2, devicePixelRatio || 1) } },
      vertexShader: `uniform float uTime; uniform float uBeat; uniform float uPx; attribute vec4 aSeed; varying float vK; varying float vS;
        void main(){
          float u = fract(aSeed.x + uTime * 0.045 * aSeed.w) * 6.2831853; // round the tube
          float v = aSeed.y + uTime * 0.05 * (1.4 - aSeed.z);              // round the axis, a slow swirl
          float R = 6.2 * aSeed.z, r = 5.9 * aSeed.z;
          // up through the centre, out over the top, down the outside, back in at the bottom
          vec3 p = vec3((R - r * cos(u)) * cos(v), r * sin(u) * 1.12, (R - r * cos(u)) * sin(v));
          p *= 1.0 + uBeat * 0.05;
          vK = u / 6.2831853;
          vS = aSeed.w;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.4 + 1.8 * aSeed.w) * uPx * (40.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float uBeat; varying float vK; varying float vS;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          vec3 rise = vec3(1.0, 0.95, 0.8), top = vec3(1.0, 0.72, 0.3), fall = vec3(0.75, 0.45, 1.0), back = vec3(1.0, 0.45, 0.55);
          vec3 c = vK < 0.25 ? mix(rise, top, vK * 4.0) : vK < 0.5 ? mix(top, fall, (vK - 0.25) * 4.0) : vK < 0.75 ? mix(fall, back, (vK - 0.5) * 4.0) : mix(back, rise, (vK - 0.75) * 4.0);
          gl_FragColor = vec4(c * a * (0.55 + 0.3 * vS + uBeat * 0.35), 1.0);
        }`,
    });
    sc.add(new THREE.Points(geo, this.flowMat));

    // the heart: a radiant core that beats
    this.heartMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uBeat: { value: 0 } },
      vertexShader: 'varying vec3 vL; varying vec3 vN; varying vec3 vV; void main(){ vL = normalize(position); vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform float uTime; uniform float uBeat; varying vec3 vL; varying vec3 vN; varying vec3 vV; ${this.noise}
        void main(){
          float n = fb(vL * 4.0 + vec3(0.0, uTime * 0.3, uTime * 0.2));
          float limb = max(dot(normalize(vN), normalize(vV)), 0.0);
          vec3 c = mix(vec3(1.0, 0.55, 0.2), vec3(1.0, 0.95, 0.8), n * 0.8 + limb * 0.4) * (1.6 + uBeat * 1.4);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.heart = new THREE.Mesh(new THREE.SphereGeometry(1.5, 48, 32), this.heartMat);
    sc.add(this.heart);
    this.corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: glow(0xffc070, 1.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.corona.scale.setScalar(9);
    sc.add(this.corona);
    this.light = new THREE.PointLight(0xffc890, 30, 60, 1.5);
    sc.add(this.light);

    // the rings that keep it turning
    this.rings = [];
    for (const [rad, col, tilt] of [[3.0, 0xffd27a, 0], [3.5, 0xb08aff, 1.1], [4.0, 0x6fe7ff, 2.1]]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.025, 6, 128), new THREE.MeshBasicMaterial({ color: glow(col, 1.6), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.set(tilt, tilt * 0.6, 0);
      sc.add(m);
      this.rings.push(m);
    }

    // the flower of life, turning slowly beneath it
    this.flower = new THREE.Mesh(new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: flowerTexture(), color: glow(0xffd090, 0.5), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.flower.position.y = -7.2;
    sc.add(this.flower);

    // streams of life force flowing out to every dome (and home)
    this.streams = [];
    DOME_COLS.forEach((col, i) => {
      const a = (i / DOME_COLS.length) * TAU + 0.3;
      const pts = [new THREE.Vector3(0, 6.5, 0), new THREE.Vector3(Math.cos(a) * 9, 12, Math.sin(a) * 9), new THREE.Vector3(Math.cos(a) * 24, 10 + (i % 2) * 6, Math.sin(a) * 24), new THREE.Vector3(Math.cos(a) * 70, 18 + (i % 3) * 8, Math.sin(a) * 70)];
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(col) }, uO: { value: i * 0.37 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uO; varying vec2 vUv;
          void main(){
            float pulse = smoothstep(0.75, 1.0, sin(vUv.x * 40.0 - uTime * 4.0 + uO * 10.0));
            float fade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.7, 1.0, vUv.x));
            gl_FragColor = vec4(uC * (0.35 + pulse * 1.6) * fade, 1.0);
          }`,
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.09, 6, false), mat);
      sc.add(tube);
      this.streams.push(mat);
    });

    // above the heart, the way out of this universe: the Source. Sealed until the journey is done.
    this.gate = new THREE.Group();
    this.gate.position.y = 14;
    sc.add(this.gate);
    this.gateStar = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), new THREE.MeshBasicMaterial({ color: glow(0xfff6e0, this.open ? 4 : 1.6) }));
    this.gateRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.03, 6, 96), new THREE.MeshBasicMaterial({ color: glow(0xfff0d0, this.open ? 2 : 0.9), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.gateRing2 = this.gateRing.clone();
    this.gateRing2.scale.setScalar(1.35);
    this.gateGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: glow(0xfff0d0, this.open ? 1.4 : 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.gateGlow.scale.setScalar(this.open ? 9 : 5);
    this.gate.add(this.gateStar, this.gateRing, this.gateRing2, this.gateGlow);
    // a thread of light from the heart up to it
    this.gate.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 7.5, 6, 1, true).translate(0, -3.75, 0), new THREE.MeshBasicMaterial({ color: glow(0xfff0d0, this.open ? 1.6 : 0.5), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })));
    this.gatePick = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.gate.add(this.gatePick);
    this.raycaster = new THREE.Raycaster();
    // its name, floating beside it
    this.gateLabel = document.createElement('div');
    this.gateLabel.className = 'wlabel inner heart tappable';
    this.gateLabel.innerHTML = '<b></b>';
    this.gateLabel.querySelector('b').textContent = this.open ? '✧ The Source · the way home is open' : '✧ The Source · sealed';
    this.gateLabel.onpointerdown = (ev) => ev.stopPropagation();
    this.gateLabel.onclick = (ev) => {
      ev.stopPropagation();
      this.touchGate();
    };
    this.ow.labels.appendChild(this.gateLabel);

    // far away, the eclipse ring seen from inside, and a few stars
    const ring = new THREE.Mesh(new THREE.TorusGeometry(170, 1.4, 8, 200), new THREE.MeshBasicMaterial({ color: glow(0xffa050, 1.0), fog: false }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -70;
    sc.add(ring);
    const sp = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(250 + Math.random() * 200);
      sp.set([v.x, v.y, v.z], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sc.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffe0c0, size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0.6 })));
  }

  // the way home: open at the end of the journey, sealed before
  touchGate() {
    if (this.open) this.ow.enterSource(false);
    else {
      const J = this.ow.journey();
      this.app.ui.toast(`The way home is sealed. Win every stage (${J.won}/${J.stages}) and land in every far dome (${J.landed}/${J.domes}).`, 4);
      this.gateFlash = 1;
      this.app.sfx.play('seal');
    }
  }

  enter() {
    this.app.ui.worldTitle({ name: 'The Heart of Sol', tag: 'Inside the black sun', lore: 'The life force of every dome is born here. Each stream carries it home.', open: true, small: true, layer: 4 });
    this.app.ui.openHeart(this.ow.journey());
  }

  // ---------------------------------------------------------------- input: drag to look round, zoom in and out (the Leave button goes out)
  down(e) {
    // a new gesture starts clean: fingers lifted in another view never reached this one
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
    // a tap on the point of light above the heart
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
    // zoomed out to the edge, the Heart stays (a wheel spun a little too far used to throw the player
    // out, as the world maps once did): the way out is the Leave button, and a note shows it
    if (this.distT > 46 * 1.02 && f > 1) this.app.ui.nudgeLeave();
    this.distT = clamp(this.distT, 7, 46);
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 62 : 50;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.t += dt;
    const t = this.t, b = heartbeat(t);
    this.flowMat.uniforms.uTime.value = t;
    this.flowMat.uniforms.uBeat.value = b;
    this.heartMat.uniforms.uTime.value = t;
    this.heartMat.uniforms.uBeat.value = b;
    this.heart.scale.setScalar(1 + b * 0.12);
    this.corona.scale.setScalar(9 + b * 3);
    this.light.intensity = 26 + b * 30;
    this.rings[0].rotation.z += dt * 0.4;
    this.rings[1].rotation.y += dt * 0.3;
    this.rings[2].rotation.x += dt * 0.25;
    this.flower.rotation.y += dt * 0.03;
    for (const m of this.streams) m.uniforms.uTime.value = t;
    // the Source above: it breathes with the heart; open, it blazes
    this.gateFlash = Math.max(0, (this.gateFlash || 0) - dt * 2);
    this.gateRing.rotation.x = Math.PI / 2 + Math.sin(t * 0.5) * 0.3;
    this.gateRing.rotation.z += dt * 0.4;
    this.gateRing2.rotation.y += dt * 0.3;
    this.gateGlow.scale.setScalar((this.open ? 9 : 5) + b * 1.5 + this.gateFlash * 4);
    if (this.camera.matrixWorldInverse) {
      const v = this.gate.position.clone().add(new THREE.Vector3(0, 1.8, 0)).project(this.camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      this.gateLabel.style.display = vis ? 'block' : 'none';
      if (vis) this.gateLabel.style.transform = `translate(${(v.x * 0.5 + 0.5) * (this.ow.vw || innerWidth)}px, ${(-v.y * 0.5 + 0.5) * (this.ow.vh || innerHeight)}px) translate(-50%, -100%)`;
    }
    // the camera drifts round on its own when you let go
    if (!this.pointers.size) {
      this.yawVel = damp(this.yawVel, 0, 2, dt);
      this.yaw += dt * (0.06 + this.yawVel * 0.02);
    }
    this.dist = damp(this.dist, this.distT, 1.6, dt);
    const cam = this.camera, cp = Math.cos(this.pitch) * this.dist;
    cam.position.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch) * this.dist + 1, Math.cos(this.yaw) * cp);
    cam.lookAt(0, 0.5, 0);
  }

  dispose() {
    if (this.gateLabel) this.gateLabel.remove();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}
