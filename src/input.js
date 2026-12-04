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
    // a short leash: the stick's base follows the thumb 24 px behind it (it was 60). To turn back,
    // the thumb had to cross the whole stick first, 65 px before the hero even began to turn: that
    // was the "loose" feel on a phone. Now it is far less (see the turn boost below).
    this.radius = 24;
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
    // where the mouse is, pressed or not (for "follow the mouse")
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.hover = { x: e.clientX, y: e.clientY };
      // a button pressed while another is already held comes as a move, not a press
      if (e.button === 2 && e.buttons & 2) this.rightPress();
    });
    canvas.addEventListener('pointerleave', () => (this.hover = null));

    canvas.addEventListener('pointerdown', (e) => {
      app.sfx.unlock();
      if (e.pointerType === 'mouse' && e.button === 2) this.rightPress();
      if (!app.acceptsMove() || this.joy.id !== null) return;
      e.preventDefault();
      const j = this.joy;
      j.id = e.pointerId;
      j.type = e.pointerType === 'mouse' ? 'mouse' : 'touch';
      j.ox = j.cx = e.clientX;
      j.oy = j.cy = e.clientY;
      j.x = j.y = 0;
      j.t0 = performance.now();
      j.moved = 0;
      // a quick tap then a touch again close by: dash (the thumb that steers never has to leave)
      const tap = this.lastTap;
      if (j.type === 'touch' && tap && j.t0 - tap.t < 300 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 70) {
        this.lastTap = null;
        if (app.mission && !app.paused) app.mission.dash();
      }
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
      const px = j.cx, py = j.cy;
      j.cx = e.clientX;
      j.cy = e.clientY;
      if (j.type === 'mouse') return;
      // A thumb coming back toward the stick's middle means "turn": that part of its move counts
      // 2.2 times (the base slides to meet it). Measured on the iPhone, a turn-back took the thumb
      // 38 px and 133 ms to flip the stick, while the hero answered the flip in 22 ms: the wait was
      // all thumb travel. Replaying that thumb through this stick (24 px leash, this boost), a full
      // turn-back takes about 92 ms, where the 32 px leash alone took 181 ms.
      const bx = px - j.ox, by = py - j.oy, bd = Math.hypot(bx, by);
      if (bd > 1) {
        const inward = -((e.clientX - px) * bx + (e.clientY - py) * by) / bd;
        if (inward > 0) {
          j.ox += (bx / bd) * inward * 1.2;
          j.oy += (by / bd) * inward * 1.2;
        }
      }
      j.moved = Math.max(j.moved || 0, Math.hypot(e.clientX - j.ox, e.clientY - j.oy));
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
      const j = this.joy;
      if (e.pointerId !== j.id) return;
      // remember a short, still touch: the first half of a double-tap
      const short = j.type === 'touch' && e.type === 'pointerup' && performance.now() - (j.t0 || 0) < 220 && (j.moved || 0) < 16;
      this.lastTap = short ? { t: performance.now(), x: e.clientX, y: e.clientY } : null;
      this.release();
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  // two right-clicks in quick succession fire the ultimate, whatever else is held
  rightPress() {
    const now = performance.now();
    if (now - (this.lastRight || 0) < 400) {
      this.lastRight = 0;
      this.app.useUlt();
    } else this.lastRight = now;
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

  // which way (and how hard) to run so the hero heads for a screen point
  steer(mission, cx, cy) {
    const P = mission.player, cam = mission.camera;
    const rect = this.canvas.getBoundingClientRect();
    const hp = this._v.set(P.x, 0.6, P.z).project(cam);
    const hx = rect.left + (hp.x * 0.5 + 0.5) * rect.width, hy = rect.top + (-hp.y * 0.5 + 0.5) * rect.height;
    const dx = cx - hx, dz = (cy - hy) / Math.max(0.4, Math.sin(mission.camPitch));
    const d = Math.hypot(dx, dz), near = Math.min(rect.width, rect.height) * 0.045;
    if (d <= near * 0.35) return [0, 0];
    const s = Math.min(1, (d - near * 0.35) / near) / d;
    return [dx * s, dz * s];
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
      // tiny dead zone (3 px), full speed at 60% of the stick (14 px)
      const m = Math.hypot(j.x, j.y);
      if (m > 0.12) {
        const s = Math.min(1, (m - 0.12) / 0.48) / m;
        x += j.x * s;
        z += j.y * s;
      }
    } else if (mission && j.id === null && this.hover && this.app.save.mouseFollow && !k.size) {
      // follow the mouse: no need to hold a button
      const [sx, sz] = this.steer(mission, this.hover.x, this.hover.y);
      x += sx;
      z += sz;
    } else if (j.id !== null && j.type === 'mouse' && mission) {
      // run the way the cursor points from the hero, as seen on screen. (Aiming at the ground under
      // the cursor made the hero chase a target that slid as the camera followed: curved, late runs.)
      // Full speed a short way out; it eases off as the cursor comes over the hero.
      const P = mission.player, cam = mission.camera;
      const rect = this.canvas.getBoundingClientRect();
      const hp = this._v.set(P.x, 0.6, P.z).project(cam);
      const hx = rect.left + (hp.x * 0.5 + 0.5) * rect.width, hy = rect.top + (-hp.y * 0.5 + 0.5) * rect.height;
      // the ground is foreshortened up the screen: a pixel up is further than a pixel across
      const dx = j.cx - hx, dz = (j.cy - hy) / Math.max(0.4, Math.sin(mission.camPitch));
      const d = Math.hypot(dx, dz), near = Math.min(rect.width, rect.height) * 0.045;
      if (d > near * 0.35) {
        const s = Math.min(1, (d - near * 0.35) / near) / d;
        x += dx * s;
        z += dz * s;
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
