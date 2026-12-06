// A hero in 3D on their card (2026-12-06, the user: "3D hero viewer"): the remade hero turning slowly on a lit disc,
// in the look picked under it (the first look or a costume), so a player sees a costume before buying or wearing it.
// Drag to turn them; tap the canvas to see them run. Its own small renderer, made when the card opens and let go
// when it closes (a phone keeps no second graphics context). A look not built yet is built a little at a time
// (models.js heroPrepSteps, a few ms a frame), so the card never stalls while it appears.
import * as THREE from 'three';
import { HERO_MODELS, heroPrepSteps, animateHero } from './models.js';

export class HeroView {
  constructor(host, color = 0x6fe7ff) {
    this.host = host;
    this.canvas = host.querySelector('canvas') || host.appendChild(document.createElement('canvas'));
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xdde8ff, 0x2a2440, 1.35));
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(2.5, 4.5, 4);
    const rim = new THREE.DirectionalLight(new THREE.Color(color), 1.1);
    rim.position.set(-3, 3, -4);
    this.scene.add(key, rim);
    // a soft disc of light under the hero
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: new THREE.Color(color), transparent: true, depthWrite: false }));
    this.disc.position.y = 0.01;
    this.scene.add(this.disc);
    this.cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    this.yaw = -0.5; this.drag = null; this.held = 0; this.run = 0; this.runWant = 0; this.t = 0;
    this.H = null; this.gen = null; this.want = null;
    const P = (e) => e.clientX;
    this.canvas.addEventListener('pointerdown', (e) => { this.drag = { x: P(e), moved: 0 }; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const dx = P(e) - this.drag.x;
      this.drag.x = P(e); this.drag.moved += Math.abs(dx);
      this.yaw += dx * 0.012; this.held = 2.5;
    });
    const up = () => {
      if (this.drag && this.drag.moved < 6) this.runWant = this.runWant ? 0 : 1; // (a tap: run, or stand)
      this.drag = null;
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', () => (this.drag = null));
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // the hero (id) in a look (a costume, or null for the first look); onReady(true) once it stands there
  show(id, cos = null, onBusy = null) {
    this.want = { id, cos };
    this.onBusy = onBusy;
    this.gen = heroPrepSteps(id, cos);
    if (this.gen) onBusy && onBusy(true);
    else this.place();
  }

  place() {
    const { id, cos } = this.want;
    this.want = null;
    if (this.H) this.scene.remove(this.H.group);
    this.H = (HERO_MODELS[id] || HERO_MODELS.lyra)(cos);
    this.scene.add(this.H.group);
    this.onBusy && this.onBusy(false);
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    // a look being built: a few ms a frame
    if (this.gen) {
      const t0 = performance.now();
      try {
        while (performance.now() - t0 < 6) {
          const r = this.gen.next();
          if (r.done) { this.gen = null; break; }
          if (r.value === 'wait') break; // (another build of this hero is under way: models.js heroPrepSteps)
        }
      } catch (e) { this.gen = null; }
      if (!this.gen && this.want) this.place();
    }
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (w && h && (w !== this.w || h !== this.h)) {
      this.w = w; this.h = h;
      this.r.setSize(w, h, false);
      this.cam.aspect = w / h;
      // (framed so the whole hero, crest and halo too, fits, a little above the middle)
      const d = h > w ? 6.6 : 5.3;
      this.cam.position.set(0, 1.3, d);
      this.cam.lookAt(0, 1.12, 0);
      this.cam.updateProjectionMatrix();
    }
    this.t += dt;
    if (this.held > 0) this.held -= dt;
    else this.yaw += dt * 0.45;
    this.run += (this.runWant - this.run) * Math.min(1, dt * 4);
    if (this.H) {
      this.H.group.rotation.y = this.yaw;
      animateHero(this.H, this.t, this.run, dt, false, false);
    }
    this.r.render(this.scene, this.cam);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    if (this.H) this.scene.remove(this.H.group);
    this.H = null;
    this.gen = null;
    this.disc.geometry.dispose();
    this.disc.material.map.dispose();
    this.disc.material.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
  }
}
