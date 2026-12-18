// The worlds' own strike moves (Dec 2026), one for each world's main map, beside the four strike.js has itself (the
// lure, the ice, the hold, the gaze). A move opens when the landmark's meter is full and asks the player for one
// thing; each has a time limit, and a player who ignores it still gets the plain strike (or the move pays a little on
// its own), so the landmark never goes quiet.
//
// Each kind is a class made once a battle by the WorldStrike (ws), which runs it:
// - info: the words (title and sub: the banner the first time a player meets it, once a save; short: the banner at
//   the first of each battle after that; label: the meter's words while it is on)
// - open(first): the move begins (first: the first strike of the battle, which gives more time)
// - step(dt, k): a frame while it is open (k: its time so far); returns 'wake' (the landmark wakes and its beams fall
//   where target says), 'plain' (not done: the plain strike), 'done' (it has struck on its own) or nothing
// - beams, target(i): how many beams and where each lands ([x, z], or null for the plain strike's choice)
// - onBeam(i, x, z): after each beam lands; meter(): 0..1 on the meter; bonus(): how full the next charge starts
// - note(n): the words after it ([title, sub] or nothing); update(dt): every frame (its look); end(): it is over
// - play(m, app, go): how the test driver (tools/movesim.js) plays it
// Built with plain basic materials (additive, or laid on where the floor is pale), once, while the battle loads; every
// mesh is never culled, so the battle's warm-up draws it and no shader is built in the middle of a fight.
import * as THREE from 'three';
import { rand, TAU } from './util.js';

const R = 38; // (the arena's floor)

// a flat piece of the ground's light: a mesh lying on the floor, never culled
function flat(parent, geo, color, opacity = 0, blending = THREE.AdditiveBlending) {
  const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending, depthWrite: false }));
  o.rotation.x = -Math.PI / 2;
  o.frustumCulled = false;
  o.visible = false;
  parent.add(o);
  return o;
}

// a strip on the ground from (x1, z1) to (x2, z2), w wide (its geometry a 1 x 1 plane along x, lying flat)
function lay(o, x1, z1, x2, z2, w, y = 0.06) {
  const dx = x2 - x1, dz = z2 - z1;
  o.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  o.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx));
  o.scale.set(Math.max(0.001, Math.hypot(dx, dz)), w, 1);
}

// is (x, z) inside the polygon (a list of [x, z])
function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// how far (x, z) lies from the segment (ax, az)-(bx, bz), and where along it (0..1)
function toSeg(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
  return [Math.hypot(x - (ax + dx * t), z - (az + dz * t)), t];
}

// the swarm's middle near (x, z), or null
function swarmMid(m, x, z, r) {
  let sx = 0, sz = 0, n = 0;
  for (const e of m.query(x, z, r).slice()) {
    if (e.dead || e.fixed) continue;
    sx += e.x;
    sz += e.z;
    n++;
  }
  return n ? [sx / n, sz / n, n] : null;
}

class Move {
  constructor(ws) {
    this.ws = ws;
    this.m = ws.m;
    this.g = new THREE.Group();
    ws.g.add(this.g);
    this.beams = 5;
  }
  get tint() {
    return this.ws.tint;
  }
  target() {
    return null;
  }
  // (it may open now: some wait for the world's own danger to pass)
  ready() {
    return true;
  }
  onBeam() {}
  bonus() {
    return 0;
  }
  update() {}
  end() {}
  // a standing piece of the move's light (a shard, a post's pillar), never culled
  upright(geo, color, opacity = 0, side = THREE.FrontSide) {
    const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side }));
    o.frustumCulled = false;
    o.visible = false;
    this.g.add(o);
    return o;
  }
  // n spots round the hero, d0 to d1 away, spread round it (the first up the screen), on the floor and clear of
  // anything solid; on a phone held upright, no more than a few steps to the side, and as far up or down the screen
  // instead (one fell off the screen; at 4.2 m they sat cut in half on the real iPhone's edge)
  spots(n, d0, d1) {
    const m = this.m, P = m.player, obs = m.obstacles || [], out = [], a0 = rand(-0.5, 0.5);
    const tall = innerWidth / innerHeight < 0.8, side = tall ? 3.2 : 99;
    for (let i = 0; i < n; i++) {
      let best = null;
      for (let j = 0; j < 14 && !best; j++) {
        const a = a0 + (i / n) * TAU + rand(-0.35, 0.35), d = rand(d0, d1) * (j > 8 ? 0.7 : 1);
        let sx = Math.max(-side, Math.min(side, Math.sin(a) * d)), up = Math.cos(a) >= -0.2 ? 1 : -1;
        let dz = -(Math.abs(sx) < Math.abs(Math.sin(a) * d) ? up * Math.sqrt(d * d - sx * sx) : Math.cos(a) * d);
        // (below the hero the phone shows less floor, and its corners hold the dash and ultimate buttons)
        if (tall && dz > 0) (sx = Math.max(-2.2, Math.min(2.2, sx))), (dz = Math.min(dz, 4.8));
        const x = P.x + sx, z = P.z + dz;
        if (Math.hypot(x, z) > R - 3 || obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.4)) continue;
        best = [x, z];
      }
      // (nowhere clear: towards the middle of the floor)
      out.push(best || [P.x * 0.6, P.z * 0.6]);
    }
    return out;
  }
  // the thickest knot of the swarm within r of (x, z), not on a spot already struck
  densest(x, z, r) {
    const m = this.m, ws = this.ws;
    let best = null, bestN = -1;
    for (const e of m.query(x, z, r).slice()) {
      if (e.dead || e.fixed || Math.hypot(e.x - x, e.z - z) > r) continue;
      if (ws.hit.some(([hx, hz]) => Math.hypot(hx - e.x, hz - e.z) < ws.rad)) continue;
      const n = m.query(e.x, e.z, ws.rad).length;
      if (n > bestN) (bestN = n), (best = e);
    }
    return best ? [best.x, best.z] : null;
  }
  // the hero takes a light hit from the move (without the hit's own shake: a shake each hit jittered the view)
  hurtHero(d, by) {
    const m = this.m, sh = m.shake;
    m.damagePlayer(d * ((m.diff && m.diff.dmg) || 1), by);
    m.shake = sh;
  }
}

// ---------------------------------------------------------------- the Moon: the orbit
// Earth's light runs behind the hero as a trail; a loop the hero closes round the swarm fills with Earthlight, and
// everything inside it burns (the first beam fills it, the rest fall on its thickest knots).
const ORB_T = 9, ORB_T1 = 10.5, ORB_N = 90, ORB_STEP = 0.55, ORB_CLOSE = 1.6, ORB_AREA = 9, ORB_EDGE = 1.5;

class Orbit extends Move {
  static info = { title: 'EARTH IS WATCHING', sub: "Run a loop round the swarm · Earth's light fills it", short: 'Run a loop round them', label: 'RUN A LOOP' };
  constructor(ws) {
    super(ws);
    const geo = new THREE.PlaneGeometry(1, 1), col = new THREE.Color(this.tint);
    this.segs = [];
    for (let i = 0; i < ORB_N; i++) this.segs.push(flat(this.g, geo, col, 0));
    this.fillMat = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(0.55), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.fill = new THREE.Mesh(new THREE.BufferGeometry(), this.fillMat);
    this.fill.frustumCulled = false;
    this.fill.visible = false;
    this.g.add(this.fill);
  }
  open(first) {
    const P = this.m.player;
    this.T = first ? ORB_T1 : ORB_T;
    this.pts = [[P.x, P.z, 0]];
    this.poly = null;
    this.fade = 0;
  }
  step(dt, k) {
    const P = this.m.player, pts = this.pts, [lx, lz] = pts[pts.length - 1];
    if (Math.hypot(P.x - lx, P.z - lz) >= ORB_STEP) {
      pts.push([P.x, P.z, k]);
      if (pts.length > ORB_N) pts.shift();
      // closed: the hero is back near a point the trail passed a while ago, round a ring of some size
      for (let j = 0; j < pts.length - 12; j++) {
        if (Math.hypot(P.x - pts[j][0], P.z - pts[j][1]) > ORB_CLOSE) continue;
        const poly = pts.slice(j).map(([x, z]) => [x, z]);
        let a = 0;
        for (let i = 0, h = poly.length - 1; i < poly.length; h = i++) a += (poly[h][0] - poly[i][0]) * (poly[h][1] + poly[i][1]);
        if (Math.abs(a) / 2 < ORB_AREA) continue;
        this.close(poly);
        return 'wake';
      }
    }
    return k >= this.T ? 'plain' : null;
  }
  close(poly) {
    this.poly = poly;
    let cx = 0, cz = 0;
    for (const [x, z] of poly) (cx += x), (cz += z);
    this.mid = [cx / poly.length, cz / poly.length];
    // the fill: a fan from the middle (the loop is near enough round)
    const v = [];
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      v.push(this.mid[0], 0.05, this.mid[1], ax, 0.05, az, bx, 0.05, bz);
    }
    this.fill.geometry.dispose();
    this.fill.geometry = new THREE.BufferGeometry();
    this.fill.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    this.fill.visible = true;
    this.m.rings.spawn(this.mid[0], this.mid[1], 3, this.tint, 0.5);
    this.m.app.sfx.play('rise');
  }
  // (the swarm inside stays inside while the light comes)
  holdInside() {
    if (!this.poly) return;
    const [cx, cz] = this.mid;
    for (const e of this.m.query(cx, cz, 16).slice()) if (!e.dead && !e.fixed && this.holds(e)) this.ws.holdFoe(e);
  }
  target(i) {
    if (!this.poly) return null;
    if (i === 0) return this.mid;
    const [cx, cz] = this.mid, ws = this.ws;
    let best = null, bestN = -1;
    for (const e of this.m.query(cx, cz, 14).slice()) {
      if (e.dead || e.fixed || !inside(this.poly, e.x, e.z)) continue;
      if (ws.hit.some(([x, z]) => Math.hypot(x - e.x, z - e.z) < ws.rad)) continue;
      const n = this.m.query(e.x, e.z, ws.rad).length;
      if (n > bestN) (bestN = n), (best = e);
    }
    if (best) return [best.x, best.z];
    const p = this.poly[Math.floor((i / this.beams) * this.poly.length)];
    return [(p[0] + cx) / 2, (p[1] + cz) / 2];
  }
  // inside the loop or on its line (the swarm chasing the hero runs along the trail)
  holds(e) {
    const p = this.poly;
    if (inside(p, e.x, e.z)) return true;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length];
      if (toSeg(e.x, e.z, ax, az, bx, bz)[0] < ORB_EDGE + (e.r || 0.5)) return true;
    }
    return false;
  }
  // the first beam fills the loop: every foe inside it and on its line burns
  onBeam(i) {
    if (i !== 0 || !this.poly) return;
    const [cx, cz] = this.mid;
    for (const e of this.m.query(cx, cz, 16).slice()) {
      if (e.dead || e.fixed || !this.holds(e)) continue;
      this.ws.caught++;
      this.ws.burnFoe(e, 1, 0.35);
    }
  }
  meter() {
    return 1 - this.ws.k / this.T;
  }
  bonus() {
    return Math.min(0.5, (this.ws.caught || 0) / 40);
  }
  note(n) {
    if (n >= 3) return [n + ' CAUGHT', n >= 12 ? "Earth's light filled your loop" : 'Run your loop round more of them'];
  }
  update(dt) {
    const ws = this.ws, st = ws.state, pts = this.pts;
    if (!pts) return;
    if (st === 1 || st === 2) this.holdInside();
    const on = st === 4 || st === 1 || st === 2;
    this.fade = on ? 1 : Math.max(0, this.fade - dt / 0.5);
    const t = this.m.t, beat = 0.5 + 0.5 * Math.sin(t * 9), now = st === 4 ? ws.k : 1e9;
    for (let i = 0; i < ORB_N; i++) {
      const s = this.segs[i];
      if (i >= pts.length - 1 || !this.fade) {
        s.visible = false;
        continue;
      }
      const [ax, az, at] = pts[i], [bx, bz] = pts[i + 1];
      lay(s, ax, az, bx, bz, this.poly ? 0.5 : 0.32);
      s.visible = true;
      // (a fresh trail is bright and dims as it ages: the hero sees where it can still close)
      const age = this.poly ? 0 : Math.min(1, (now - at) / 6);
      s.material.opacity = (this.poly ? 0.75 + 0.25 * beat : 0.65 - 0.4 * age) * this.fade;
    }
    this.fillMat.opacity = this.poly ? (st === 1 ? 0.18 + 0.12 * beat : 0.3) * this.fade : 0;
    if (!this.fade) this.fill.visible = false;
  }
  end() {
    this.pts = null;
    this.poly = null;
    for (const s of this.segs) s.visible = false;
    this.fill.visible = false;
  }
  // (the test driver: round the swarm's middle, four or five metres out)
  play(m, a, go) {
    const P = m.player, mid = swarmMid(m, P.x, P.z, 12) || [P.x, P.z - 4];
    const dx = P.x - mid[0], dz = P.z - mid[1], d = Math.hypot(dx, dz) || 1;
    go(a, -dz / d + (dx / d) * (4.5 - d) * 0.4, dx / d + (dz / d) * (4.5 - d) * 0.4);
  }
}

// ---------------------------------------------------------------- Orion: the arrow
// A line runs ahead of the hero the way it runs, drawing like a bow for a few seconds; then it holds still and the
// Belt's light falls all along it, and a bolt pierces every foe on it. The player aims by running through the swarm.
// (its beams' blasts are narrow and round: the plain strike's wide ones killed as many with the line aimed anywhere)
// (and a line through fewer than ARW_MIN foes misses: the faint strike; aimed anywhere it struck as hard)
const ARW_T = 3, ARW_T1 = 4, ARW_LEN = 22, ARW_W = 1.4, ARW_BLAST = { rad: 2.4 }, ARW_MIN = 4;
// (on the line when it looses: aimed at the swarm 8-46 foes, run in circles 0-2; Dec 2026)

class Arrow extends Move {
  static info = { title: "THE BELT DRAWS ITS BOW", sub: 'Run the way you want it to fly · the arrow falls along your line', short: 'Aim it through them', label: 'AIM THE ARROW' };
  constructor(ws) {
    super(ws);
    const geo = new THREE.PlaneGeometry(1, 1), col = new THREE.Color(this.tint);
    this.line = flat(this.g, geo, col.clone().multiplyScalar(0.5), 0);
    // (its drawn part near white: the docks' floor grid is the Belt's own blue)
    const hot = new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.55);
    this.drawn = flat(this.g, geo, hot, 0);
    this.head = flat(this.g, new THREE.CircleGeometry(1, 3), hot, 0);
    this.dir = [0, -1];
  }
  open(first) {
    this.T = first ? ARW_T1 : ARW_T;
    this.aim();
    this.locked = false;
  }
  // (the line follows the way the hero runs, smoothly; standing still, it keeps its last way)
  aim(dt = 1) {
    const P = this.m.player, s = Math.hypot(P.vx, P.vz);
    if (s > 1) {
      const k = Math.min(1, dt * 6), dx = this.dir[0] + (P.vx / s - this.dir[0]) * k, dz = this.dir[1] + (P.vz / s - this.dir[1]) * k, l = Math.hypot(dx, dz) || 1;
      this.dir = [dx / l, dz / l];
    }
    // (out to its length, or the floor's edge)
    const [dx, dz] = this.dir, b = P.x * dx + P.z * dz, c = P.x * P.x + P.z * P.z - (R - 1) ** 2;
    this.len = Math.max(4, Math.min(ARW_LEN, -b + Math.sqrt(Math.max(0, b * b - c))));
    this.from = [P.x + dx * 1.2, P.z + dz * 1.2];
  }
  step(dt, k) {
    this.aim(dt);
    if (k < this.T) return null;
    this.locked = true;
    return this.inLane() >= ARW_MIN ? 'wake' : 'plain';
  }
  // how many foes the line runs through now
  inLane() {
    const [ax, az] = this.from, bx = ax + this.dir[0] * this.len, bz = az + this.dir[1] * this.len;
    let n = 0;
    for (const e of this.m.query((ax + bx) / 2, (az + bz) / 2, this.len / 2 + 2)) if (!e.dead && !e.fixed && toSeg(e.x, e.z, ax, az, bx, bz)[0] < ARW_W + 1 + (e.r || 0.5)) n++;
    return n;
  }
  target(i) {
    const f = ((i + 0.5) / this.beams) * this.len;
    return [this.from[0] + this.dir[0] * f, this.from[1] + this.dir[1] * f];
  }
  blast() {
    return ARW_BLAST;
  }
  // (the test driver: run the way with the most foes in the line's lane)
  play(m, a, go) {
    const P = m.player, near = m.query(P.x, P.z, ARW_LEN).slice();
    let best = 0, bx = this.dir[0], bz = this.dir[1];
    for (let j = 0; j < 16; j++) {
      const dx = Math.cos((j / 16) * TAU), dz = Math.sin((j / 16) * TAU);
      let n = 0;
      for (const e of near) if (!e.dead && toSeg(e.x, e.z, P.x, P.z, P.x + dx * ARW_LEN, P.z + dz * ARW_LEN)[0] < ARW_W + 1) n++;
      if (n > best) (best = n), (bx = dx), (bz = dz);
    }
    go(a, bx, bz);
  }
  // the first beam looses the bolt: every foe on the line is pierced
  onBeam(i) {
    if (i !== 0) return;
    const [ax, az] = this.from, bx = ax + this.dir[0] * this.len, bz = az + this.dir[1] * this.len;
    for (const e of this.m.query((ax + bx) / 2, (az + bz) / 2, this.len / 2 + 2).slice()) {
      if (e.dead || e.fixed || toSeg(e.x, e.z, ax, az, bx, bz)[0] > ARW_W + (e.r || 0.5)) continue;
      this.ws.caught++;
      this.ws.burnFoe(e, 1, 0.35);
    }
    this.bolt = 0.5;
    this.m.particles.burst(bx, 0.8, bz, this.tint, 18, 6, 0.14, 0.5, 2);
  }
  meter() {
    return this.ws.k / this.T;
  }
  bonus() {
    return Math.min(0.4, (this.ws.caught || 0) / 40);
  }
  note(n) {
    if (n >= 3) return [n + ' PIERCED', n >= 12 ? "The Belt's arrow flew true" : 'Aim it through the swarm'];
  }
  update(dt) {
    const ws = this.ws, st = ws.state;
    const on = (st === 4 || st === 1 || (st === 2 && ws.k < 0.6)) && !ws.plain;
    if (this.bolt > 0) this.bolt -= dt;
    if (!on && !(this.bolt > 0)) {
      this.line.visible = this.drawn.visible = this.head.visible = false;
      return;
    }
    const [ax, az] = this.from, [dx, dz] = this.dir, L = this.len, t = this.m.t;
    const u = st === 4 ? Math.min(1, ws.k / this.T) : 1, beat = 0.5 + 0.5 * Math.sin(t * (st === 1 ? 30 : 8 + 10 * u));
    lay(this.line, ax, az, ax + dx * L, az + dz * L, ARW_W * 2);
    lay(this.drawn, ax, az, ax + dx * L * u, az + dz * L * u, st === 4 ? 0.3 : 0.5 + 0.3 * beat);
    this.line.material.opacity = (st === 4 ? 0.12 + 0.06 * beat : 0.22 + 0.1 * beat) * (this.bolt > 0 && st !== 4 && st !== 1 ? this.bolt * 2 : 1);
    this.drawn.material.opacity = st === 4 ? 0.55 + 0.3 * u : Math.max(0, st === 1 ? 0.9 : this.bolt * 2);
    // (the arrow's head at the line's end)
    this.head.position.set(ax + dx * L, 0.07, az + dz * L);
    this.head.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx));
    this.head.scale.setScalar(1.1);
    this.head.material.opacity = this.drawn.material.opacity;
    this.line.visible = this.drawn.visible = this.head.visible = true;
  }
  end() {
    this.line.visible = this.drawn.visible = this.head.visible = false;
    this.bolt = 0;
  }
}

// ---------------------------------------------------------------- Antares: the embers
// For a few seconds the giant marks the ground where the hero steps; a moment later an ember falls on each mark. The
// hero keeps moving (an ember that falls on it burns it a little) and the swarm on its trail burns. (Not while the
// stage's own solar flare is coming or sweeping: that one says get into the shade and stay.)
// (an ember falls 0.6 s after its mark: when the swarm chasing the hero reaches it; at 1.1 s the swarm had passed it)
const FLR_T = 6, FLR_T1 = 7, FLR_EVERY = 0.4, FLR_DELAY = 0.6, FLR_R = 2.4, FLR_N = 20, FLR_HURT = 5, FLR_HIT = 1.5;

class Embers extends Move {
  static info = { title: 'THE GIANT SHEDS ITS EMBERS', sub: 'Keep moving · embers fall where you stepped and burn the swarm that follows', short: 'Keep moving', label: 'KEEP MOVING' };
  ready() {
    const F = this.m.flares;
    return !F || (F.state === 0 && F.t > FLR_T1 + 1.5);
  }
  constructor(ws) {
    super(ws);
    const col = new THREE.Color(this.tint);
    const ring = new THREE.RingGeometry(0.86, 1, 40), dot = new THREE.CircleGeometry(1, 32);
    this.marks = [];
    for (let i = 0; i < FLR_N; i++) this.marks.push({ ring: flat(this.g, ring, col, 0), dot: flat(this.g, dot, col.clone().multiplyScalar(0.4), 0), t: -1 });
  }
  open(first) {
    this.T = first ? FLR_T1 : FLR_T;
    this.next = 0.2;
    this.i = 0;
    this.n = 0;
    for (const k of this.marks) k.t = -1;
  }
  step(dt, k) {
    const P = this.m.player;
    if (k < this.T && k >= this.next) {
      this.next += FLR_EVERY;
      const mk = this.marks[this.i++ % FLR_N];
      mk.t = 0;
      mk.x = P.x;
      mk.z = P.z;
      for (const o of [mk.ring, mk.dot]) {
        o.position.set(P.x, 0.06, P.z);
        o.scale.setScalar(FLR_R);
        o.visible = true;
      }
    }
    let live = 0;
    for (const mk of this.marks) {
      if (mk.t < 0) continue;
      mk.t += dt;
      if (mk.t < FLR_DELAY) {
        live++;
        continue;
      }
      // the ember: the star's beam on the mark, the swarm on it burns, and the hero if it stayed
      mk.t = -1;
      mk.ring.visible = mk.dot.visible = false;
      this.ws.beamAt(this.n++ % 8, mk.x, mk.z, { rad: FLR_R, foe: 1, elite: 0.3, shake: 0.1, quiet: this.n % 2 === 0 });
      if (Math.hypot(P.x - mk.x, P.z - mk.z) < FLR_HIT) this.hurtHero(FLR_HURT, 'An ember');
    }
    return k >= this.T && !live ? 'done' : null;
  }
  meter() {
    return 1 - this.ws.k / this.T;
  }
  note(n) {
    if (n >= 3) return [n + ' BURNED', n >= 12 ? 'The embers fell on your trail' : 'Lead them along your trail'];
  }
  update() {
    const t = this.m.t;
    for (const mk of this.marks) {
      if (mk.t < 0) continue;
      const u = mk.t / FLR_DELAY, beat = 0.5 + 0.5 * Math.sin(t * (10 + 20 * u));
      mk.ring.scale.setScalar(FLR_R * (1.5 - 0.5 * u));
      mk.ring.material.opacity = 0.35 + 0.5 * u * beat;
      mk.dot.material.opacity = 0.08 + 0.22 * u;
    }
  }
  end() {
    for (const mk of this.marks) {
      mk.t = -1;
      mk.ring.visible = mk.dot.visible = false;
    }
  }
}

// ---------------------------------------------------------------- Maldek: the shards
// Three shards of the broken world fall round the hero; touching all three in time joins them with light, and
// everything inside the three (and on its edges) burns, then the fleet's beams fall on the shards and the middle.
// (the edges burn a wide band: the swarm the hero led from shard to shard trails along them; at 1.2 m it burned
// hardly more than the faint strike; Dec 2026)
const SHD_T = 10, SHD_T1 = 12, SHD_TOUCH = 1.6, SHD_EDGE = 2.4;

class Shards extends Move {
  static info = { title: 'THE SHARDS FALL', sub: 'Touch all three shards · their light joins round the swarm', short: 'Touch all three', label: 'TOUCH THE SHARDS' };
  constructor(ws) {
    super(ws);
    const col = new THREE.Color(this.tint), ring = new THREE.RingGeometry(0.82, 1, 36), dot = new THREE.CircleGeometry(1, 28);
    const gem = new THREE.OctahedronGeometry(0.42, 0), strip = new THREE.PlaneGeometry(1, 1);
    this.sh = [];
    for (let i = 0; i < 3; i++) {
      this.sh.push({ ring: flat(this.g, ring, col, 0), dot: flat(this.g, dot, col.clone().multiplyScalar(0.45), 0), gem: this.upright(gem, col, 0), edge: flat(this.g, strip, col, 0) });
    }
    this.fillMat = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    this.fill = new THREE.Mesh(fg, this.fillMat);
    this.fill.frustumCulled = false;
    this.fill.visible = false;
    this.g.add(this.fill);
  }
  open(first) {
    this.T = first ? SHD_T1 : SHD_T;
    const at = this.spots(3, 6, 8.5);
    this.sh.forEach((s, i) => {
      s.x = at[i][0];
      s.z = at[i][1];
      s.on = false;
      s.drop = 0;
      for (const o of [s.ring, s.dot]) o.position.set(s.x, 0.06, s.z), o.scale.setScalar(1.3), (o.visible = true);
      s.gem.visible = true;
    });
    this.joined = false;
  }
  get tri() {
    return this.sh.map((s) => [s.x, s.z]);
  }
  step(dt, k) {
    const P = this.m.player;
    let n = 0;
    for (const s of this.sh) {
      if (!s.on && s.drop >= 1 && Math.hypot(P.x - s.x, P.z - s.z) < SHD_TOUCH) {
        s.on = true;
        this.m.rings.spawn(s.x, s.z, 1.8, this.tint, 0.4);
        this.m.particles.burst(s.x, 1.2, s.z, this.tint, 14, 5, 0.12, 0.45, 2);
        this.m.app.sfx.play('crystal');
      }
      if (s.on) n++;
    }
    if (n === 3) {
      this.joined = true;
      const v = this.fill.geometry.attributes.position;
      this.tri.forEach(([x, z], i) => v.setXYZ(i, x, 0.05, z));
      v.needsUpdate = true;
      this.fill.visible = true;
      this.m.app.sfx.play('rise');
      return 'wake';
    }
    return k >= this.T ? 'plain' : null;
  }
  // inside the three, or on an edge
  holds(e) {
    const t = this.tri;
    if (inside(t, e.x, e.z)) return true;
    for (let i = 0; i < 3; i++) if (toSeg(e.x, e.z, t[i][0], t[i][1], t[(i + 1) % 3][0], t[(i + 1) % 3][1])[0] < SHD_EDGE + (e.r || 0.5)) return true;
    return false;
  }
  mid() {
    const t = this.tri;
    return [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
  }
  target(i) {
    if (!this.joined) return null;
    return i === 0 ? this.mid() : i <= 3 ? this.tri[i - 1] : this.densest(...this.mid(), 9) || this.mid();
  }
  onBeam(i) {
    if (i !== 0 || !this.joined) return;
    const [cx, cz] = this.mid();
    for (const e of this.m.query(cx, cz, 12).slice()) {
      if (e.dead || e.fixed || !this.holds(e)) continue;
      this.ws.caught++;
      this.ws.burnFoe(e, 1, 0.35);
    }
  }
  meter() {
    return 1 - this.ws.k / this.T;
  }
  bonus() {
    return Math.min(0.5, (this.ws.caught || 0) / 40);
  }
  note(n) {
    if (n >= 3) return [n + ' CAUGHT', n >= 12 ? 'The shards joined round them' : 'Join the shards round the swarm'];
  }
  update(dt) {
    const ws = this.ws, st = ws.state, t = this.m.t;
    if (!this.sh[0].ring.visible) return;
    const on = st === 4 || st === 1 || st === 2, fade = on ? 1 : Math.max(0, 1 - ws.k / 0.4);
    const beat = 0.5 + 0.5 * Math.sin(t * 7);
    const tri = this.tri;
    this.sh.forEach((s, i) => {
      // (each falls from high up, then turns)
      s.drop = Math.min(1, (s.drop || 0) + dt / 0.35);
      s.gem.position.set(s.x, 1.3 + (1 - s.drop) * 9 + Math.sin(t * 2 + i) * 0.15, s.z);
      s.gem.rotation.y = t * 1.6 + i;
      s.gem.scale.set(1, 2.4, 1);
      s.gem.material.opacity = (s.on ? 1 : 0.55 + 0.25 * beat) * fade;
      s.ring.material.opacity = (s.on ? 0.8 : 0.35 + 0.35 * beat) * fade;
      s.dot.material.opacity = (s.on ? 0.35 : 0.06) * fade;
      // (an edge shows between two touched shards)
      const nx = this.sh[(i + 1) % 3], both = s.on && nx.on;
      lay(s.edge, tri[i][0], tri[i][1], tri[(i + 1) % 3][0], tri[(i + 1) % 3][1], both ? 0.5 + 0.2 * beat : 0.18);
      s.edge.visible = true;
      s.edge.material.opacity = (both ? 0.85 : s.on || nx.on ? 0.25 : 0.1) * fade;
    });
    this.fillMat.opacity = this.joined ? 0.25 * fade : 0;
    if (!fade) this.end();
  }
  end() {
    for (const s of this.sh) s.ring.visible = s.dot.visible = s.gem.visible = s.edge.visible = false;
    this.fill.visible = false;
    this.joined = false;
  }
  play(m, a, go) {
    const P = m.player, left = this.sh.filter((s) => !s.on).sort((p, q) => Math.hypot(P.x - p.x, P.z - p.z) - Math.hypot(P.x - q.x, P.z - q.z));
    if (left.length) go(a, left[0].x - P.x, left[0].z - P.z);
    else go(a, 0, 0);
  }
}

// ---------------------------------------------------------------- Venus: the tether
// A Sentinel's post lights near the hero; touching it ties a line of light from the post to the hero for a few
// seconds, and every foe the line crosses burns: the hero swings it round the post through the swarm.
// (wider and hotter than first built: done, it burned hardly more than the faint strike; Dec 2026)
const TET_T = 8, TET_T1 = 10, TET_ON = 6, TET_W = 1.3, TET_DPS = 6, TET_ELITE = 0.4, TET_TOUCH = 1.6;

class Tether extends Move {
  static info = { title: 'THE SENTINEL OFFERS ITS LIGHT', sub: 'Touch the post · its light follows you, swing it through the swarm', short: 'Touch the post', label: 'TOUCH THE POST' };
  constructor(ws) {
    super(ws);
    const col = new THREE.Color(this.tint), strip = new THREE.PlaneGeometry(1, 1);
    this.ring = flat(this.g, new THREE.RingGeometry(0.8, 1, 36), col, 0);
    this.pillar = this.upright(new THREE.CylinderGeometry(0.28, 0.5, 7, 12, 1, true).translate(0, 3.5, 0), col, 0, THREE.DoubleSide);
    this.glow = flat(this.g, strip, col.clone().multiplyScalar(0.5), 0);
    this.core = flat(this.g, strip, new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.5), 0);
  }
  open(first) {
    this.T = first ? TET_T1 : TET_T;
    [this.x, this.z] = this.spots(1, 5, 6.5)[0];
    this.ring.position.set(this.x, 0.06, this.z);
    this.ring.scale.setScalar(1.3);
    this.pillar.position.set(this.x, 0, this.z);
    this.ring.visible = this.pillar.visible = true;
    this.on = -1; // (how long the tether has been tied; -1 not yet)
  }
  step(dt, k) {
    const m = this.m, P = m.player;
    if (this.on < 0) {
      if (Math.hypot(P.x - this.x, P.z - this.z) < TET_TOUCH) {
        this.on = 0;
        this.ws.beamAt(0, this.x, this.z, { shake: 0.2 });
        if (this.ws.lab) this.ws.lab.textContent = 'SWING THE LIGHT';
        return null;
      }
      return k >= this.T ? 'plain' : null;
    }
    this.on += dt;
    // the line burns what it crosses (plain foes in a moment, elites slowly)
    const ax = this.x, az = this.z, bx = P.x, bz = P.z, L = Math.hypot(bx - ax, bz - az);
    for (const e of m.query((ax + bx) / 2, (az + bz) / 2, L / 2 + 2).slice()) {
      if (e.dead || e.fixed || toSeg(e.x, e.z, ax, az, bx, bz)[0] > TET_W + (e.r || 0.5)) continue;
      e.hp -= e.maxHp * (e.elite ? TET_ELITE : TET_DPS) * dt;
      e.flash = 0.06;
      if (e.hp <= 0) {
        this.ws.caught++;
        m.kill(e, true);
      }
    }
    return this.on >= TET_ON ? 'done' : null;
  }
  meter() {
    return this.on < 0 ? 1 - this.ws.k / this.T : 1 - this.on / TET_ON;
  }
  note(n) {
    if (n >= 3) return [n + ' BURNED', n >= 12 ? 'The Sentinel swept them away' : 'Swing it through the swarm'];
  }
  update(dt) {
    const ws = this.ws, st = ws.state, t = this.m.t, P = this.m.player;
    if (!this.ring.visible) return;
    const on = st === 4, fade = on ? 1 : Math.max(0, 1 - ws.k / 0.4), beat = 0.5 + 0.5 * Math.sin(t * 8);
    const tied = this.on >= 0;
    this.ring.material.opacity = (tied ? 0.8 : 0.4 + 0.4 * beat) * fade;
    this.pillar.material.opacity = (tied ? 0.5 : 0.25 + 0.2 * beat) * fade;
    if (tied) {
      lay(this.glow, this.x, this.z, P.x, P.z, TET_W * 2, 0.07);
      lay(this.core, this.x, this.z, P.x, P.z, 0.35 + 0.1 * beat, 0.08);
      this.glow.visible = this.core.visible = true;
      this.glow.material.opacity = 0.3 * fade;
      this.core.material.opacity = (0.75 + 0.25 * beat) * fade;
      if (Math.random() < 0.5) {
        const u = Math.random();
        this.m.particles.burst(this.x + (P.x - this.x) * u, 0.4, this.z + (P.z - this.z) * u, this.tint, 2, 2, 0.1, 0.3, 1);
      }
    }
    if (!fade) this.end();
  }
  end() {
    this.ring.visible = this.pillar.visible = this.glow.visible = this.core.visible = false;
    this.on = -1;
  }
  play(m, a, go) {
    const P = m.player;
    if (this.on < 0) return go(a, this.x - P.x, this.z - P.z);
    // (round the post, six metres out)
    const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1;
    go(a, -dz / d + (dx / d) * (6 - d) * 0.4, dx / d + (dz / d) * (6 - d) * 0.4);
  }
}

// ---------------------------------------------------------------- the Pleiades: the true light
// Three lights open round the hero: two are the False Light's (they flicker), one is a Sister's (steady). Stepping
// into the true one brings seven beams down round it; a false one breaks, burns the hero a little, and the landmark
// answers only faintly.
const TRU_T = 7, TRU_T1 = 9, TRU_TOUCH = 1.5, TRU_HURT = 10;

class TrueLight extends Move {
  static info = { title: 'THE FALSE LIGHT HIDES AMONG THEM', sub: 'Step into the true light · it holds steady, the false ones flicker', short: 'Find the steady light', label: 'THE STEADY LIGHT' };
  constructor(ws) {
    super(ws);
    this.beams = 7;
    const col = new THREE.Color(this.tint), ring = new THREE.RingGeometry(0.86, 1, 40), dot = new THREE.CircleGeometry(1, 32);
    const pillar = new THREE.CylinderGeometry(0.5, 0.9, 5, 14, 1, true).translate(0, 2.5, 0);
    this.lights = [];
    for (let i = 0; i < 3; i++) this.lights.push({ ring: flat(this.g, ring, col, 0), dot: flat(this.g, dot, col.clone().multiplyScalar(0.5), 0), pillar: this.upright(pillar, col, 0, THREE.DoubleSide) });
  }
  open(first) {
    this.T = first ? TRU_T1 : TRU_T;
    const at = this.spots(3, 5, 7), tr = Math.floor(Math.random() * 3);
    this.lights.forEach((l, i) => {
      l.x = at[i][0];
      l.z = at[i][1];
      l.true = i === tr;
      l.flick = 1;
      l.gone = false;
      for (const o of [l.ring, l.dot]) o.position.set(l.x, 0.06, l.z), o.scale.setScalar(1.5), (o.visible = true);
      l.pillar.position.set(l.x, 0, l.z);
      l.pillar.visible = true;
    });
    this.chosen = null;
  }
  step(dt, k) {
    const P = this.m.player;
    for (const l of this.lights) {
      if (l.gone || Math.hypot(P.x - l.x, P.z - l.z) > TRU_TOUCH) continue;
      this.chosen = l;
      if (l.true) {
        this.m.app.sfx.play('crystal');
        return 'wake';
      }
      // a false one: it breaks in the hero's face
      l.gone = true;
      this.m.particles.burst(l.x, 1, l.z, 0xffffff, 24, 7, 0.12, 0.5, 2);
      this.m.app.sfx.play('zap');
      this.hurtHero(TRU_HURT, 'The false light');
      this.m.app.ui.banner('A FALSE LIGHT', 'The true one holds steady', 1.4);
      return 'plain';
    }
    return k >= this.T ? 'plain' : null;
  }
  target(i) {
    const l = this.chosen;
    if (!l || !l.true) return null;
    return i === 0 ? [l.x, l.z] : this.densest(l.x, l.z, 11) || [l.x + Math.cos(i) * 3.5, l.z + Math.sin(i) * 3.5];
  }
  meter() {
    return 1 - this.ws.k / this.T;
  }
  bonus() {
    return this.chosen && this.chosen.true ? 0.25 : 0;
  }
  note(n) {
    if (n >= 3) return [n + ' CAUGHT', 'You found the true light'];
  }
  update() {
    const ws = this.ws, st = ws.state, t = this.m.t;
    if (!this.lights[0].ring.visible) return;
    const live = st === 4, fade = live ? 1 : Math.max(0, 1 - ws.k / 0.4);
    for (const l of this.lights) {
      // (the false ones flicker: they drop out now and then, for a moment)
      if (!l.true && Math.random() < 0.06) l.flick = Math.random() < 0.5 ? 0.15 : 0.6;
      else l.flick += (1 - l.flick) * 0.25;
      // (once the true one is found, the false ones are gone)
      const show = !this.chosen || !this.chosen.true || l === this.chosen;
      const f = show ? (l.gone ? 0 : l.true ? 1 : l.flick) * fade : 0;
      const beat = 0.5 + 0.5 * Math.sin(t * 3);
      l.ring.material.opacity = (0.55 + 0.15 * beat) * f;
      l.dot.material.opacity = 0.16 * f;
      l.pillar.material.opacity = (0.22 + 0.06 * beat) * f;
    }
    if (!fade) this.end();
  }
  end() {
    for (const l of this.lights) l.ring.visible = l.dot.visible = l.pillar.visible = false;
  }
  play(m, a, go) {
    const P = m.player, l = this.lights.find((x) => x.true);
    if (l) go(a, l.x - P.x, l.z - P.z);
  }
}

// ---------------------------------------------------------------- Sirius: the tide
// The tide gathers round the hero (a wide ring that follows it); when it turns, every foe inside is pulled in to
// a ring round the hero and held there, and Sirius' light falls on that ring. The player gets among the swarm: the
// tide rises only while TID_MIN foes are within TID_NEAR of the hero (at first it turned on a timer, and a hero
// running from the swarm got as much; Dec 2026). Not risen in time: the faint strike.
const TID_T = 6, TID_T1 = 7, TID_R = 9, TID_TO = 2.6, TID_PULL = 0.45, TID_HOLD = 1.6, TID_NEAR = 4, TID_MIN = 8, TID_FILL = 1.6;
// (a hero running from the swarm has 2-5 foes within 4 m, one in among them dozens; measured with level-ups on)

class Tide extends Move {
  static info = { title: 'THE TIDE RETURNS', sub: 'Get among the swarm · the tide pulls them to you, and the star strikes', short: 'Get among them', label: 'GET AMONG THEM' };
  constructor(ws) {
    super(ws);
    this.beams = 6;
    const col = new THREE.Color(this.tint);
    this.edge = flat(this.g, new THREE.RingGeometry(0.97, 1, 72), col, 0);
    this.wave = flat(this.g, new THREE.RingGeometry(0.9, 1, 72), new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.4), 0);
    this.disc = flat(this.g, new THREE.CircleGeometry(1, 48), col.clone().multiplyScalar(0.3), 0);
  }
  open(first) {
    this.T = first ? TID_T1 : TID_T;
    this.fill = 0;
    this.pull = -1;
    this.taken = [];
    this.edge.visible = this.wave.visible = this.disc.visible = true;
  }
  step(dt, k) {
    const m = this.m, P = m.player;
    if (this.pull < 0) {
      this.at = [P.x, P.z];
      let n = 0;
      for (const e of m.query(P.x, P.z, TID_NEAR)) if (!e.dead && !e.fixed && Math.hypot(e.x - P.x, e.z - P.z) < TID_NEAR) n++;
      this.fill = n >= TID_MIN ? this.fill + dt / TID_FILL : Math.max(0, this.fill - dt / (TID_FILL * 3));
      if (this.fill < 1) return k >= this.T ? 'plain' : null;
      // the tide turns: every foe inside is taken towards the hero
      this.pull = 0;
      this.taken = [];
      for (const e of m.query(P.x, P.z, TID_R).slice()) {
        if (e.dead || e.fixed) continue;
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
        if (d > TID_R || d < 0.01) continue;
        const to = Math.min(d, TID_TO + rand(-0.4, 0.6));
        this.taken.push({ e, x0: e.x, z0: e.z, x1: P.x + (dx / d) * to, z1: P.z + (dz / d) * to });
      }
      m.app.sfx.play('surf');
      return null;
    }
    this.pull += dt;
    const u = Math.min(1, this.pull / TID_PULL), s = u * u * (3 - 2 * u);
    for (const t of this.taken) {
      const e = t.e;
      if (e.dead) continue;
      e.x = t.x0 + (t.x1 - t.x0) * s;
      e.z = t.z0 + (t.z1 - t.z0) * s;
      this.ws.holdFoe(e, 0.95, TID_HOLD);
    }
    if (u < 1) return null;
    m.particles.burst(this.at[0], 0.4, this.at[1], this.tint, 30, 8, 0.14, 0.6, 2);
    m.app.sfx.play('splash');
    return 'wake';
  }
  // (Sirius' light falls on the ring the tide left round the hero)
  target(i) {
    if (this.pull < 0) return null;
    const a = (i / this.beams) * TAU + 0.3;
    return [this.at[0] + Math.cos(a) * TID_TO, this.at[1] + Math.sin(a) * TID_TO];
  }
  meter() {
    return this.pull < 0 ? Math.min(1, this.fill) : 1;
  }
  bonus() {
    return Math.min(0.5, (this.ws.caught || 0) / 40);
  }
  note(n) {
    if (n >= 3) return [n + ' CAUGHT', n >= 12 ? 'The tide brought them to you' : 'Stand among more of them'];
  }
  update() {
    const ws = this.ws, st = ws.state, t = this.m.t;
    if (!this.edge.visible) return;
    const live = (st === 4 || st === 1 || st === 2) && !ws.plain, fade = live ? 1 : Math.max(0, 1 - ws.k / 0.4);
    const [x, z] = this.at || [this.m.player.x, this.m.player.z];
    const u = st === 4 && this.pull < 0 ? Math.min(1, this.fill) : 1, beat = 0.5 + 0.5 * Math.sin(t * (4 + 8 * u));
    const r = this.pull < 0 ? TID_R : TID_R + (TID_TO - TID_R) * Math.min(1, this.pull / TID_PULL);
    for (const o of [this.edge, this.wave, this.disc]) o.position.set(x, 0.06, z);
    this.edge.scale.setScalar(TID_R);
    this.edge.material.opacity = (0.3 + 0.3 * beat) * fade * (this.pull < 0 ? 1 : 0.4);
    // (the wave: rises with the tide, then rushes in)
    this.wave.scale.setScalar(this.pull < 0 ? TID_R * (1.25 - 0.25 * u) : r);
    this.wave.material.opacity = (this.pull < 0 ? 0.15 + 0.4 * u : 0.8) * fade;
    this.disc.scale.setScalar(this.pull < 0 ? TID_R : r);
    this.disc.material.opacity = (0.05 + 0.08 * u) * fade;
    if (!fade) this.end();
  }
  end() {
    this.edge.visible = this.wave.visible = this.disc.visible = false;
    this.pull = -1;
    this.at = null;
  }
}

// ---------------------------------------------------------------- Draco: the shatter
// The Gate's frost freezes every foe near the hero solid; while they stand frozen, the hero shatters each one it
// runs into. When the frost lets go, the Gate's beams fall on what is left.
// (the Gate's beams only for a hero who shattered SHT_MIN: at first they fell anyway, and a hero who ran off got as
// many; Dec 2026)
const SHT_R = 10, SHT_T = 5, SHT_T1 = 6, SHT_REACH = 1.1, SHT_MIN = 5;

class Shatter extends Move {
  static info = { title: 'THE FROST GATE OPENS', sub: 'The swarm near you freezes solid · run into them to shatter them', short: 'Shatter them', label: 'SHATTER THEM' };
  constructor(ws) {
    super(ws);
    const col = new THREE.Color(this.tint);
    this.frost = flat(this.g, new THREE.CircleGeometry(1, 48), col.clone().multiplyScalar(0.35), 0);
    this.edge = flat(this.g, new THREE.RingGeometry(0.95, 1, 72), col, 0);
  }
  open(first) {
    const m = this.m, P = m.player;
    this.T = first ? SHT_T1 : SHT_T;
    this.at = [P.x, P.z];
    this.ice = [];
    this.cracked = new Set(); // (elites, once cracked, are let go)
    for (const e of m.query(P.x, P.z, SHT_R).slice()) {
      if (e.dead || e.fixed || Math.hypot(e.x - P.x, e.z - P.z) > SHT_R) continue;
      this.ice.push(e);
      this.ws.holdFoe(e, 1, 0.3);
    }
    for (const o of [this.frost, this.edge]) o.position.set(P.x, 0.06, P.z), (o.visible = true);
    m.rings.spawn(P.x, P.z, SHT_R, this.tint, 0.6);
    m.particles.burst(P.x, 0.5, P.z, 0xe8fbff, 40, 10, 0.12, 0.6, 2);
    m.app.sfx.play('seal');
    this.snd = 0;
  }
  step(dt, k) {
    const m = this.m, P = m.player, pr = P.r || 0.6;
    this.snd -= dt;
    for (const e of this.ice) {
      if (e.dead) continue;
      this.ws.holdFoe(e, 1, 0.3);
      if (Math.hypot(e.x - P.x, e.z - P.z) > pr + (e.r || 0.5) + SHT_REACH) continue;
      // shattered (an elite only cracks: half its health)
      this.ws.caught++;
      m.particles.burst(e.x, 0.8, e.z, 0xe8fbff, 12, 6, 0.1, 0.45, 2);
      if (!this.ws.burnFoe(e, 1, 0.5)) this.cracked.add(e);
      if (this.snd <= 0) (this.snd = 0.08), m.app.sfx.play('shard');
    }
    this.ice = this.ice.filter((e) => !e.dead && !this.cracked.has(e));
    if (!this.ice.length) return 'wake';
    return k >= this.T ? (this.ws.caught >= SHT_MIN ? 'wake' : 'plain') : null;
  }
  meter() {
    return 1 - this.ws.k / this.T;
  }
  bonus() {
    return Math.min(0.4, (this.ws.caught || 0) / 50);
  }
  note(n) {
    if (n >= 3) return [n + ' SHATTERED', n >= 12 ? 'The frost broke them' : 'Run into the frozen ones'];
  }
  update() {
    const ws = this.ws, st = ws.state;
    if (!this.frost.visible) return;
    const live = st === 4, fade = live ? 1 - Math.min(1, ws.k / this.T) * 0.6 : Math.max(0, 0.4 - ws.k);
    const u = Math.min(1, (st === 4 ? ws.k : 1) / 0.35);
    this.frost.scale.setScalar(SHT_R * u);
    this.edge.scale.setScalar(SHT_R * u);
    this.frost.material.opacity = 0.16 * fade;
    this.edge.material.opacity = 0.5 * fade;
    if (fade <= 0) this.end();
  }
  end() {
    this.frost.visible = this.edge.visible = false;
    this.ice = [];
  }
}

// ---------------------------------------------------------------- Lyra: the strings
// Four strings of light lie across the ground round the hero (a frame of two each way); running across one plucks
// it: the Harp's light falls where it was crossed and a wave runs both ways along it, burning every foe on it; the
// string rings on a moment after, burning the swarm that follows the hero across it (the wave alone came and went
// before the swarm reached the string: 7 kills a strike, Dec 2026).
const STR_T = 8, STR_T1 = 10, STR_GAP = 3.5, STR_LEN = 22, STR_W = 1.3, STR_WAVE = 0.6, STR_RING = 1.8;

class Strings extends Move {
  static info = { title: 'THE STRINGS ARE TUNED', sub: 'Run across the strings · each one you cross sings through the swarm', short: 'Cross the strings', label: 'CROSS A STRING' };
  constructor(ws) {
    super(ws);
    // (on a pale floor, the map's own ring colour laid on: added light vanished on Vega's pale shore)
    const own = ws.S.ring != null, bl = own ? THREE.NormalBlending : THREE.AdditiveBlending;
    const col = new THREE.Color(own ? ws.S.ring : this.tint), strip = new THREE.PlaneGeometry(1, 1);
    const wave = own ? new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.25) : new THREE.Color(0xffffff);
    this.str = [];
    for (let i = 0; i < 4; i++) this.str.push({ glow: flat(this.g, strip, own ? col : col.clone().multiplyScalar(0.5), 0, bl), core: flat(this.g, strip, col, 0, bl), w1: flat(this.g, strip, wave, 0, bl), w2: flat(this.g, strip, wave, 0, bl) });
  }
  open(first) {
    const P = this.m.player;
    this.T = first ? STR_T1 : STR_T;
    this.last = [P.x, P.z];
    this.n = 0;
    // (two across the screen, two up it; each cut to the floor)
    const lines = [[P.x - STR_GAP, P.z, 0, 1], [P.x + STR_GAP, P.z, 0, 1], [P.x, P.z - STR_GAP, 1, 0], [P.x, P.z + STR_GAP, 1, 0]];
    this.str.forEach((s, i) => {
      const [x, z, dx, dz] = lines[i];
      const b = x * dx + z * dz, c = x * x + z * z - (R - 1) ** 2, h = Math.sqrt(Math.max(0, b * b - c));
      const t0 = Math.max(-STR_LEN / 2, -b - h), t1 = Math.min(STR_LEN / 2, -b + h);
      s.a = [x + dx * t0, z + dz * t0];
      s.b = [x + dx * t1, z + dz * t1];
      s.len = Math.max(0.1, t1 - t0);
      s.ok = t1 - t0 > 2;
      s.wave = -1;
      s.done = !s.ok;
      s.burned = new Set();
      s.glow.visible = s.core.visible = s.ok;
    });
  }
  step(dt, k) {
    const m = this.m, P = m.player, [lx, lz] = this.last;
    let busy = false;
    for (const s of this.str) {
      // crossed: the hero's step from last frame cuts the string
      if (!s.done && s.wave < 0) {
        const c = cut(lx, lz, P.x, P.z, s.a[0], s.a[1], s.b[0], s.b[1]);
        if (c != null) {
          s.wave = 0;
          s.c = c;
          const cx = s.a[0] + (s.b[0] - s.a[0]) * c, cz = s.a[1] + (s.b[1] - s.a[1]) * c;
          this.ws.beamAt(this.n++ % 8, cx, cz, { shake: 0.15, quiet: true });
          m.app.sfx.play('pluck');
        }
      }
      if (s.wave < 0 || s.done) continue;
      // the wave runs both ways from the crossing, burning what lies on the string as it passes
      s.wave += dt;
      const f = Math.min(1, s.wave / STR_WAVE) * s.len;
      const [ax, az] = s.a, [bx, bz] = s.b;
      for (const e of m.query((ax + bx) / 2, (az + bz) / 2, s.len / 2 + 2).slice()) {
        if (e.dead || e.fixed || s.burned.has(e)) continue;
        const [d, t] = toSeg(e.x, e.z, ax, az, bx, bz);
        if (d > STR_W + (e.r || 0.5) || Math.abs(t - s.c) * s.len > f) continue;
        s.burned.add(e);
        this.ws.caught++;
        this.ws.burnFoe(e, 1, 0.35);
      }
      if (s.wave >= STR_WAVE + STR_RING) s.done = true;
      else busy = true;
    }
    this.last = [P.x, P.z];
    if (busy) return null;
    const plucked = this.str.filter((s) => s.ok && s.wave >= 0).length, all = this.str.every((s) => s.done);
    if (all || k >= this.T) return plucked ? 'done' : 'plain';
    return null;
  }
  meter() {
    return 1 - this.ws.k / this.T;
  }
  note(n) {
    if (n >= 3) return [n + ' BURNED', n >= 12 ? 'The strings sang through them' : 'Cross a string as they follow you'];
  }
  update() {
    const ws = this.ws, st = ws.state, t = this.m.t;
    if (!this.str.some((s) => s.glow.visible)) return;
    const fade = st === 4 ? 1 : Math.max(0, 1 - ws.k / 0.4);
    this.str.forEach((s, i) => {
      if (!s.ok) return;
      const [ax, az] = s.a, [bx, bz] = s.b, beat = 0.5 + 0.5 * Math.sin(t * 6 + i * 1.7);
      const sung = s.wave >= 0;
      // (an unplucked string shivers; a plucked one rings bright, then dims)
      lay(s.glow, ax, az, bx, bz, STR_W * 1.4);
      lay(s.core, ax, az, bx, bz, sung ? 0.3 : 0.12 + 0.05 * beat);
      const ring = sung ? Math.max(0, 1 - Math.max(0, s.wave - STR_WAVE) / STR_RING) : 0, hum = 0.5 + 0.5 * Math.sin(t * 40);
      s.glow.material.opacity = (sung ? (0.12 + 0.2 * ring) * (0.8 + 0.2 * hum) : 0.06 + 0.05 * beat) * fade;
      s.core.material.opacity = (sung ? 0.2 + 0.75 * ring : 0.55 + 0.3 * beat) * fade;
      // the two wave fronts
      const on = sung && s.wave < STR_WAVE;
      s.w1.visible = s.w2.visible = on;
      if (on) {
        const f = Math.min(1, s.wave / STR_WAVE), dx = (bx - ax) / s.len, dz = (bz - az) / s.len;
        const c = s.c * s.len;
        for (const [w, sgn] of [[s.w1, 1], [s.w2, -1]]) {
          const p = Math.max(0, Math.min(s.len, c + sgn * f * s.len)), q = Math.max(0, Math.min(s.len, p - sgn * 1.6));
          lay(w, ax + dx * q, az + dz * q, ax + dx * p, az + dz * p, 0.6, 0.08);
          w.material.opacity = 0.9 * fade;
        }
      }
    });
    if (!fade) this.end();
  }
  end() {
    for (const s of this.str) s.glow.visible = s.core.visible = s.w1.visible = s.w2.visible = false;
  }
}

// where the step (x1, z1)-(x2, z2) cuts the string (ax, az)-(bx, bz): the share along the string, or null
function cut(x1, z1, x2, z2, ax, az, bx, bz) {
  const rx = x2 - x1, rz = z2 - z1, sx = bx - ax, sz = bz - az, den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((ax - x1) * sz - (az - z1) * sx) / den, u = ((ax - x1) * rz - (az - z1) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u : null;
}

// ---------------------------------------------------------------- Arcturus: be still
// The domes ask the hero to be still: a ring round the hero fills while it stands still (and empties while it
// runs); full, the hero is mended a little and a pulse of healing light burns the swarm round it.
const STL_T = 10, STL_T1 = 12, STL_FILL = 2.2, STL_R = 7, STL_HEAL = 0.12;

class Stillness extends Move {
  static info = { title: 'THE DOMES ASK FOR STILLNESS', sub: 'Stand still until the ring fills · it mends you and burns the swarm round you', short: 'Be still', label: 'BE STILL' };
  constructor(ws) {
    super(ws);
    this.beams = 6;
    const col = new THREE.Color(this.tint);
    this.edge = flat(this.g, new THREE.RingGeometry(0.96, 1, 72), col, 0);
    this.fillR = flat(this.g, new THREE.RingGeometry(0.93, 1, 72), new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.35), 0);
    this.disc = flat(this.g, new THREE.CircleGeometry(1, 48), col.clone().multiplyScalar(0.3), 0);
  }
  open(first) {
    this.T = first ? STL_T1 : STL_T;
    this.p = 0;
    this.full = false;
    this.edge.visible = this.fillR.visible = this.disc.visible = true;
  }
  step(dt, k) {
    const m = this.m, P = m.player;
    this.at = [P.x, P.z];
    const still = (P.moving || 0) < 0.15;
    this.p = Math.max(0, Math.min(1, this.p + (still ? dt / STL_FILL : -dt * 0.8)));
    if (this.p >= 1) {
      this.full = true;
      const add = m.stats.maxHp * STL_HEAL;
      m.hp = Math.min(m.stats.maxHp, m.hp + add);
      m.floater(P.x, 2.7, P.z, '+' + Math.round(add), 'heal');
      m.particles.burst(P.x, 1, P.z, 0x8affb0, 30, 6, 0.14, 0.6, 3);
      m.app.sfx.play('heal');
      return 'wake';
    }
    return k >= this.T ? 'plain' : null;
  }
  target(i) {
    if (!this.full) return null;
    const a = (i / this.beams) * TAU, [x, z] = this.at;
    return [x + Math.cos(a) * 4, z + Math.sin(a) * 4];
  }
  // the first beam's pulse: every foe in the ring burns
  onBeam(i) {
    if (i !== 0 || !this.full) return;
    const [x, z] = this.at;
    for (const e of this.m.query(x, z, STL_R).slice()) {
      if (e.dead || e.fixed || Math.hypot(e.x - x, e.z - z) > STL_R + (e.r || 0.5)) continue;
      this.ws.caught++;
      this.ws.burnFoe(e, 1, 0.35);
    }
    this.m.rings.spawn(x, z, STL_R, this.tint, 0.6);
  }
  meter() {
    return this.p;
  }
  bonus() {
    return this.full ? 0.25 : 0;
  }
  note(n) {
    if (n >= 3) return [n + ' CAUGHT', 'Stillness mended you'];
  }
  update() {
    const ws = this.ws, st = ws.state, t = this.m.t, P = this.m.player;
    if (!this.edge.visible) return;
    const live = st === 4 || (this.full && (st === 1 || st === 2)), fade = live ? 1 : Math.max(0, 1 - ws.k / 0.4);
    const [x, z] = st === 4 ? [P.x, P.z] : this.at || [P.x, P.z], still = (P.moving || 0) < 0.15;
    const beat = 0.5 + 0.5 * Math.sin(t * (still ? 4 : 12));
    for (const o of [this.edge, this.fillR, this.disc]) o.position.set(x, 0.06, z);
    this.edge.scale.setScalar(STL_R);
    this.edge.material.opacity = (still ? 0.55 : 0.25 + 0.3 * beat) * fade;
    // (the filling ring: out from the hero to the edge)
    this.fillR.scale.setScalar(Math.max(0.3, STL_R * this.p));
    this.fillR.material.opacity = (0.35 + 0.45 * this.p) * fade;
    this.disc.scale.setScalar(STL_R);
    this.disc.material.opacity = (0.04 + 0.1 * this.p) * fade;
    if (!fade) this.end();
  }
  end() {
    this.edge.visible = this.fillR.visible = this.disc.visible = false;
    this.full = false;
  }
}

// ---------------------------------------------------------------- Nibiru: the ember moon
// A burning piece of the Ember moon falls: its shadow on the ground grows as it comes, and the moon's pull holds
// every foe under it. The hero leads the swarm under the shadow and gets out before it lands: all under it burn,
// the hero too.
const EMB_T = 4, EMB_T1 = 5, EMB_R = 5.5, EMB_HURT = 15;

class EmberMoon extends Move {
  static info = { title: 'THE EMBER MOON FALLS', sub: 'Lead the swarm under its shadow · get out before it lands', short: 'Lead them under, get out', label: 'UNDER, THEN OUT' };
  constructor(ws) {
    super(ws);
    const col = new THREE.Color(this.tint);
    this.shade = flat(this.g, new THREE.CircleGeometry(1, 48), 0x120302, 0, THREE.NormalBlending);
    this.edge = flat(this.g, new THREE.RingGeometry(0.95, 1, 72), col, 0);
    this.ball = this.upright(new THREE.SphereGeometry(1.4, 18, 12), col, 0);
    this.heart = this.upright(new THREE.SphereGeometry(0.8, 14, 10), 0xfff0d0, 0);
  }
  open(first) {
    this.T = first ? EMB_T1 : EMB_T;
    [this.x, this.z] = this.spots(1, 5, 7)[0];
    for (const o of [this.shade, this.edge]) o.position.set(this.x, 0.06, this.z), (o.visible = true);
    this.ball.visible = this.heart.visible = true;
    const top = this.ws.tops[0].p;
    this.from = top.clone();
    this.landed = false;
  }
  step(dt, k) {
    const m = this.m, P = m.player;
    // (the moon's pull holds every foe under the shadow)
    for (const e of m.query(this.x, this.z, EMB_R).slice()) if (!e.dead && !e.fixed && Math.hypot(e.x - this.x, e.z - this.z) < EMB_R) this.ws.holdFoe(e, 0.75);
    if (k < this.T) return null;
    // it lands
    this.landed = true;
    for (const e of m.query(this.x, this.z, EMB_R + 1).slice()) {
      if (e.dead || e.fixed || Math.hypot(e.x - this.x, e.z - this.z) > EMB_R + (e.r || 0.5)) continue;
      this.ws.caught++;
      this.ws.burnFoe(e, 1, 0.5);
    }
    if (Math.hypot(P.x - this.x, P.z - this.z) < EMB_R - 0.3) this.hurtHero(EMB_HURT, 'The Ember moon');
    m.rings.spawn(this.x, this.z, EMB_R * 1.3, this.tint, 0.7);
    m.rings.spawn(this.x, this.z, EMB_R * 0.6, 0xfff0d0, 0.4);
    m.particles.burst(this.x, 0.8, this.z, this.tint, 50, 12, 0.18, 0.8, 4);
    m.particles.burst(this.x, 0.5, this.z, 0x3a1a10, 24, 6, 0.22, 0.9, 2);
    m.shake = Math.max(m.shake || 0, 0.45);
    m.app.sfx.play('boom');
    m.app.sfx.play('slam');
    return 'done';
  }
  meter() {
    return 1 - this.ws.k / this.T;
  }
  note(n) {
    if (n >= 3) return [n + ' CRUSHED', n >= 12 ? 'The Ember moon fell on them' : 'Lead more of them under it'];
  }
  update() {
    const ws = this.ws, st = ws.state, t = this.m.t;
    if (!this.shade.visible) return;
    const live = st === 4, u = live ? Math.min(1, ws.k / this.T) : 1, fade = live ? 1 : Math.max(0, 1 - ws.k / 0.5);
    const beat = 0.5 + 0.5 * Math.sin(t * (5 + 20 * u));
    this.shade.scale.setScalar(EMB_R * (0.4 + 0.6 * u));
    this.shade.material.opacity = (0.15 + 0.4 * u) * fade;
    this.edge.scale.setScalar(EMB_R);
    this.edge.material.opacity = (0.35 + 0.45 * u * beat + (this.landed ? 0.3 : 0)) * fade;
    // the burning piece comes down from the moon (faster at the end)
    const f = u * u, x = this.from.x + (this.x - this.from.x) * f, y = this.from.y * (1 - f) + 1.2 * f, z = this.from.z + (this.z - this.from.z) * f;
    this.ball.position.set(x, y, z);
    this.heart.position.set(x, y, z);
    this.ball.material.opacity = live ? 0.55 : 0;
    this.heart.material.opacity = live ? 0.9 : 0;
    if (!fade) this.end();
  }
  end() {
    this.shade.visible = this.edge.visible = this.ball.visible = this.heart.visible = false;
  }
  play(m, a, go) {
    const P = m.player, k = this.ws.k;
    const dx = this.x - P.x, dz = this.z - P.z, d = Math.hypot(dx, dz) || 1;
    if (k < this.T - 1.4) go(a, dx, dz);
    else go(a, -dx / d, -dz / d);
  }
}

// the kinds, by the name a map's STRIKES entry gives as its move
export const KINDS = { orbit: Orbit, arrow: Arrow, embers: Embers, shards: Shards, tether: Tether, truelight: TrueLight, tide: Tide, shatter: Shatter, strings: Strings, stillness: Stillness, embermoon: EmberMoon };
