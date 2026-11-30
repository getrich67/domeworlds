import * as THREE from 'three';

// Controls, matching what survivor-style games use:
//  - touch: floating joystick anywhere on screen; full speed after a short drag
//  - mouse: hold the button and the hero runs toward the cursor
//  - keyboard: WASD / arrow keys
export class Input {
  constructor(canvas, app) {
    this.app = app;
    this.canvas = canvas;
    this.keys = new Set();
    this.joy = { id: null, type: null, ox: 0, oy: 0, x: 0, y: 0, cx: 0, cy: 0 };
    this.radius = 60;
    this.base = document.getElementById('joyBase');
    this.knob = document.getElementById('joyKnob');
    this.cursor = document.getElementById('cursorMark');
    this._mv = { x: 0, z: 0 };
    this._v = new THREE.Vector3();

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      app.onKey(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.release();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      app.sfx.unlock();
      if (e.pointerType === 'mouse' && e.button === 2) {
        const now = performance.now();
        if (now - (this.lastRight || 0) < 400) {
          this.lastRight = 0;
          app.useUlt();
        } else this.lastRight = now;
      }
      if (!app.acceptsMove() || this.joy.id !== null) return;
      e.preventDefault();
      const j = this.joy;
      j.id = e.pointerId;
      j.type = e.pointerType === 'mouse' ? 'mouse' : 'touch';
      j.ox = j.cx = e.clientX;
      j.oy = j.cy = e.clientY;
      j.x = j.y = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) { /* ignore */ }
      if (j.type === 'touch') {
        this.show(true);
        this.draw();
      } else this.cursor.style.opacity = 1;
    });
    canvas.addEventListener('pointermove', (e) => {
      const j = this.joy;
      if (e.pointerId !== j.id) return;
      j.cx = e.clientX;
      j.cy = e.clientY;
      if (j.type === 'mouse') return;
      let dx = e.clientX - j.ox, dy = e.clientY - j.oy;
      const d = Math.hypot(dx, dy);
      const R = this.radius;
      if (d > R) {
        // the base follows the finger, so changing direction is instant
        j.ox += (dx / d) * (d - R);
        j.oy += (dy / d) * (d - R);
        dx = (dx / d) * R;
        dy = (dy / d) * R;
      }
      j.x = dx / R;
      j.y = dy / R;
      this.draw();
    });
    const end = (e) => {
      if (e.pointerId === this.joy.id) this.release();
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  release() {
    this.joy.id = null;
    this.joy.x = this.joy.y = 0;
    this.show(false);
    if (this.cursor) this.cursor.style.opacity = 0;
  }
  show(v) {
    this.base.style.opacity = v ? 1 : 0;
    this.knob.style.opacity = v ? 1 : 0;
  }
  draw() {
    const { ox, oy, x, y } = this.joy;
    this.base.style.transform = `translate(${ox}px, ${oy}px) translate(-50%, -50%)`;
    this.knob.style.transform = `translate(${ox + x * this.radius}px, ${oy + y * this.radius}px) translate(-50%, -50%)`;
  }

  move(mission) {
    let x = 0, z = 0;
    const k = this.keys;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) z -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) z += 1;
    const j = this.joy;
    if (j.id !== null && j.type === 'touch') {
      // tiny dead zone, full speed at ~35% of the stick
      const m = Math.hypot(j.x, j.y);
      if (m > 0.08) {
        const s = Math.min(1, (m - 0.08) / 0.27) / m;
        x += j.x * s;
        z += j.y * s;
      }
    } else if (j.id !== null && j.type === 'mouse' && mission) {
      // run toward the ground point under the cursor; ease off when it is reached
      const P = mission.player, cam = mission.camera;
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((j.cx - rect.left) / rect.width) * 2 - 1;
      const ny = -((j.cy - rect.top) / rect.height) * 2 + 1;
      const v = this._v.set(nx, ny, 0.5).unproject(cam);
      const o = cam.position;
      const dirY = v.y - o.y;
      if (dirY < -1e-4) {
        const t = -o.y / dirY;
        const dx = o.x + (v.x - o.x) * t - P.x;
        const dz = o.z + (v.z - o.z) * t - P.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          const s = Math.min(1, (d - 0.35) / 1.4) / d;
          x += dx * s;
          z += dz * s;
        }
      }
      this.cursor.style.transform = `translate(${j.cx}px, ${j.cy}px) translate(-50%, -50%)`;
    }
    const m = Math.hypot(x, z);
    if (m > 1) {
      x /= m;
      z /= m;
    }
    this._mv.x = x;
    this._mv.z = z;
    return this._mv;
  }
}
