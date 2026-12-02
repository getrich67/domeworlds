// Records a hero's trailer for the locked-hero preview (media/heroes/<id>.mp4), in the game itself.
// Dev only: run in the browser on the local server started with SHOT_DIR set (tools/serve.mjs saves
// each frame posted to /__shot), with the viewport at 1280x720, then encode the frames with ffmpeg:
//   const T = await import('/tools/hero-trailer.js');
//   await T.record('sera', 'E3', { t0: 30 });
//   ffmpeg -framerate 30 -i sera_%04d.png -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 30
//          -preset slower -tune animation -movflags +faststart -an media/heroes/sera.mp4
// Ten short scenes cut together, each a different action: a close reveal, the Light Step, the
// weapons over a crowd, an over-the-shoulder impact shot, Gather from above, the ultimate in slow
// motion, a crane up and away, a level-up burst, a low tracking run, a closing orbit with the name.
// Captions in the hero's colour on the longer scenes.
// The hero runs a steady circle (a bot that chases a slow point stops and starts, and the hero
// snaps between standing and running: it looks like blinking). Foes in the camera's way glide
// aside a little each frame (moving them all at once makes them jump).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function record(hero, stage, { name = hero, test = null, fov = 40, t0 = 40, pc = [0, 2], radius = 6.5, frame = 1 } = {}) {
  const a = window.__dw.app;
  const D = await import('/src/data.js');
  a.loop = Object.getPrototypeOf(a).loop.bind(a);
  a.startMission(stage, { trialHero: hero });
  await sleep(1200);
  a.loop = () => {};
  await sleep(50);
  const m = a.mission, H = D.HEROES[hero], P = m.player, cam = m.camera;
  // (no wardens or binders: their domes and chains would hide the hero)
  const mix = Object.keys(m.def.waves[m.def.waves.length - 1].mix).filter((k) => k !== 'warden' && k !== 'binder');
  const mv = { x: 0, z: 0 };
  a.input.move = () => mv;
  // a steady run round a circle about the middle: the tangent, held to the radius
  const steer = () => {
    const dx = P.x - pc[0], dz = P.z - pc[1], r = Math.hypot(dx, dz) || 1;
    const pull = (radius - r) * 0.25;
    mv.x = (dz / r + (dx / r) * pull) * 0.75;
    mv.z = (-dx / r + (dz / r) * pull) * 0.75;
  };
  const ring = (n, r = 12) => {
    for (let i = 0; i < n; i++) {
      const q = (i / n) * Math.PI * 2;
      m.spawn(mix[i % mix.length], P.x + Math.cos(q) * r, P.z + Math.sin(q) * r);
    }
  };
  // no damage at all (an invulnerable hero would be fine too, but a hit makes the hero blink)
  m.damagePlayer = () => {};
  const keep = () => (m.hp = m.stats.maxHp);
  m.t = t0;
  m.xpMul = 0;
  m.noEvents = true;
  m.def = { ...m.def, obj: { ...m.def.obj, at: 1e9, time: 1e9 }, mini: null }; // no boss comes
  P.x = pc[0] + radius;
  P.z = pc[1];
  for (const w in H.start) m.weapons[w] = D.WEAPONS[w].max;
  m.passives = m.passives || {};
  m.passives.amplify = 3;
  if (m.recalc) m.recalc();
  const step = (dt) => {
    keep();
    steer();
    a.update(dt);
    if (m.warn && m.warn.clear) m.warn.clear();
  };
  for (let i = 0; i < 60 * 4; i++) {
    if (i === 60 || i === 170) ring(24);
    step(1 / 60);
  }
  m.ult = 0;

  const W = 960, Hh = 540, cv = document.createElement('canvas');
  cv.width = W;
  cv.height = Hh;
  const cx = cv.getContext('2d');
  const font = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  const col = H.color;
  const weaponsTxt = Object.keys(H.start).map((w) => D.WEAPONS[w].name.toUpperCase()).join('  ·  ');
  // ten short scenes, each a different action (captions only on the longer ones: a caption needs
  // a second to be read)
  const shots = [
    { n: 33, cam: 'front', cap: [H.name.toUpperCase(), `${H.title} · ${H.lineage}`] },
    { n: 24, cam: 'dash', act: 3, do: 'dash' },
    { n: 33, cam: 'high', ring: 26, cap: ['WEAPONS', weaponsTxt] },
    { n: 24, cam: 'impact', ring: 16 },
    { n: 24, cam: 'gather', act: 2, do: 'gather' },
    { n: 48, cam: 'push', ult: 5, slow: true, cap: ['ULTIMATE', (H.ultLabel || '').toUpperCase()] },
    { n: 24, cam: 'crane' },
    { n: 27, cam: 'burst', ring: 20, act: 6, do: 'burst' },
    { n: 36, cam: 'side', ring: 22, cap: H.trait ? ['✦ ' + H.trait.name.toUpperCase(), H.trait.text] : ['HEALTH ' + H.hp + '  ·  SPEED ' + H.speed, H.desc.split('.')[0]] },
    { n: 54, cam: 'orbit', title: true },
  ];
  const fov0 = cam.fov;
  cam.fov = fov;
  cam.updateProjectionMatrix();
  const lerpA = (x, y, k) => x + ((((y - x + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k);
  const ease = (k) => k * k * (3 - 2 * k);
  let yawS = Math.atan2(P.vx || 0.01, P.vz || 1), f = 0;
  const close = (S) => !['high', 'push', 'gather', 'crane'].includes(S.cam);
  let ultDone = false;
  for (let s = 0; s < shots.length; s++) {
    const S = shots[s];
    // each shot starts from the clearest angle (no prop between the camera and the hero)
    const base = { front: 0.55, dash: Math.PI / 2, high: Math.PI + 0.4, impact: Math.PI, gather: 0, push: 0.9, crane: 0.6, burst: -0.6, side: Math.PI / 2, orbit: 2.2 }[S.cam] + yawS;
    const dGuess = { front: 5, dash: 5.5, high: 10.5, impact: 3.4, gather: 3.5, push: 9, crane: 8, burst: 6.5, side: 6.6, orbit: 4.6 }[S.cam];
    const blocked = (an) => {
      const c0x = P.x + Math.sin(an) * dGuess, c0z = P.z + Math.cos(an) * dGuess;
      if (Math.hypot(c0x, c0z) > 34) return true;
      return m.obstacles.some((o) => {
        const vx = P.x - c0x, vz = P.z - c0z, L2 = vx * vx + vz * vz;
        const t = Math.max(0, Math.min(1, ((o.x - c0x) * vx + (o.z - c0z) * vz) / L2));
        return Math.hypot(c0x + vx * t - o.x, c0z + vz * t - o.z) < o.r + 1.9;
      });
    };
    let off = 0;
    for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2, Math.PI]) {
      if (!blocked(base + o)) {
        off = o;
        break;
      }
    }
    const yaw0 = yawS + off;
    if (S.ring) ring(S.ring, 11);
    // the closing shot shows the hero clear (a lasting ultimate, like Kael's Sun Bastion, ends here)
    if (S.title && m.bastionT > 0) {
      m.bastionT = 0;
      delete m.powers.shield;
    }
    if (S.title) m.fleet = null; // (Tarn's fleet has flown by then)
    for (let i = 0; i < S.n; i++, f++) {
      // (the ultimate waits for its own scene: a full bar would fire it early)
      if (!ultDone) m.ult = 0;
      if (S.ult && i === S.ult) {
        m.ult = 1;
        m.useUlt();
        ultDone = true;
      }
      if (S.act === i) {
        if (S.do === 'dash') {
          m.dashCd = 0;
          m.dash();
        } else if (S.do === 'gather') {
          m.gatherCd = 0;
          m.gather();
        } else if (S.do === 'burst') m.levelBurst();
      }
      // close shots: no shots in flight across the lens, and foes in the way glide aside
      if (close(S) && i > 0) {
        m.ebullets.length = 0;
        if (m.lobs) m.lobs.length = 0;
        const c0x = cam.position.x, c0z = cam.position.z, vx = P.x - c0x, vz = P.z - c0z, L = Math.hypot(vx, vz) || 1, nx = -vz / L, nz = vx / L;
        for (const e of m.enemies) {
          if (e.dead) continue;
          const dc = Math.hypot(e.x - c0x, e.z - c0z);
          if (dc < 5.5) {
            const k = ((5.5 - dc) * 0.4) / (dc || 1);
            e.x += (e.x - c0x) * k;
            e.z += (e.z - c0z) * k;
          }
          const t = ((e.x - c0x) * vx + (e.z - c0z) * vz) / (L * L);
          if (t < -0.15 || t > 0.85) continue;
          const side = (e.x - c0x) * nx + (e.z - c0z) * nz;
          if (Math.abs(side) < 2.6) {
            const push = (2.6 - Math.abs(side)) * 0.4 * (side >= 0 ? 1 : -1);
            e.x += nx * push;
            e.z += nz * push;
          }
        }
      }
      const dt = S.slow && i > S.ult && i < S.ult + 36 ? 1 / 120 : 1 / 60;
      step(dt);
      step(dt);
      if (Math.hypot(P.vx, P.vz) > 0.5) yawS = lerpA(yawS, Math.atan2(P.vx, P.vz), 0.05);
      const k = i / (S.n - 1);
      let an, dist, hgt, look = 1.0, ahead = 0;
      if (S.cam === 'front') { an = yawS + off + 0.55 + k * 0.35; dist = 5 - k * 0.6; hgt = 1.7; }
      // the Light Step from the side, low, the camera keeping pace
      else if (S.cam === 'dash') { an = yawS + off + Math.PI / 2 - k * 0.3; dist = 5.5; hgt = 1.1; }
      else if (S.cam === 'high') { an = yaw0 + Math.PI + 0.4 - k * 0.6; dist = 10.5; hgt = 8; look = 0.4; }
      // over the hero's shoulder, low, looking ahead into the foes the weapons hit
      else if (S.cam === 'impact') { an = yawS + off + Math.PI + 0.45; dist = 3.9; hgt = 1.25; look = 0.7; ahead = 6; }
      // straight down from above, turning: the light pulled in by Gather
      else if (S.cam === 'gather') { an = yaw0 + k * 1.3; dist = 2.2; hgt = 13 - k * 2; look = 0; }
      else if (S.cam === 'push') { an = yaw0 + 0.9 + k * 0.2; dist = 12 - ease(k) * 6.5; hgt = 7 - ease(k) * 4.2; }
      // rising up and away after the ultimate
      else if (S.cam === 'crane') { an = yaw0 + 0.6 + k * 0.4; dist = 6 + ease(k) * 4; hgt = 1.2 + ease(k) * 7.5; look = 0.8; }
      // a level-up's burst throwing the swarm back
      else if (S.cam === 'burst') { an = yawS + off - 0.6 + k * 0.25; dist = 6.8 - k * 1.2; hgt = 3.2; look = 0.9; }
      else if (S.cam === 'side') { an = yawS + off + Math.PI / 2; dist = 6.6; hgt = 1.3; look = 1.1; }
      else { an = yaw0 + 2.2 + k * 1.1; dist = 4.6 - k * 0.5; hgt = 1.5 + k * 0.5; look = 1.05; }
      // (a taller hero, like Rigel with his star over his head, needs the camera further back)
      dist *= frame;
      hgt *= frame;
      look *= frame;
      cam.position.set(P.x + Math.sin(an) * dist, hgt, P.z + Math.cos(an) * dist);
      // (ahead: the camera looks past the hero, along the way they run)
      cam.lookAt(P.x - Math.sin(an) * ahead, look, P.z - Math.cos(an) * ahead);
      a.render();
      cx.drawImage(a.canvas, 0, 0, W, Hh);
      const vg = cx.createRadialGradient(W / 2, Hh / 2, Hh * 0.35, W / 2, Hh / 2, W * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.42)');
      cx.fillStyle = vg;
      cx.fillRect(0, 0, W, Hh);
      // a quick flash on each cut (lighter than before: there are many cuts now)
      if (s > 0 && i < 2) {
        cx.fillStyle = `rgba(255,255,255,${[0.26, 0.09][i]})`;
        cx.fillRect(0, 0, W, Hh);
      }
      const fa = Math.min(1, Math.max(0, (i - 3) / 5)) * Math.min(1, Math.max(0, (S.n - 2 - i) / 5));
      cx.save();
      cx.globalAlpha = fa;
      cx.shadowColor = 'rgba(0,0,0,0.7)';
      cx.shadowBlur = 10;
      if (S.cap) {
        const x0 = 38, y0 = Hh - 70, slide = (1 - Math.min(1, (i - 4) / 10)) * 18;
        cx.fillStyle = col;
        cx.fillRect(x0, y0 - 22, 4, 52);
        cx.font = `800 15px ${font}`;
        cx.letterSpacing = '4px';
        cx.fillText(S.cap[0], x0 + 16 + slide, y0 - 6);
        cx.font = `700 26px ${font}`;
        cx.letterSpacing = '1px';
        cx.fillStyle = '#ffffff';
        cx.fillText(S.cap[1], x0 + 16 + slide, y0 + 24);
      }
      if (S.title) {
        cx.globalAlpha = Math.min(1, Math.max(0, (i - 8) / 14));
        cx.font = `900 74px ${font}`;
        cx.letterSpacing = '10px';
        cx.fillStyle = '#ffffff';
        cx.shadowColor = col;
        cx.shadowBlur = 28;
        cx.fillText(H.name.toUpperCase(), 44, Hh - 92);
        cx.shadowBlur = 8;
        cx.shadowColor = 'rgba(0,0,0,0.7)';
        cx.font = `700 19px ${font}`;
        cx.letterSpacing = '5px';
        cx.fillStyle = col;
        cx.fillText(`${H.title.toUpperCase()}  ·  ${H.lineage.toUpperCase()}`, 50, Hh - 56);
      }
      cx.restore();
      if (!test) await fetch('/__shot?name=' + name + '_' + String(f).padStart(4, '0'), { method: 'POST', body: cv.toDataURL('image/png') });
      else if (test.includes(f)) await fetch('/__shot?name=t_' + name + '_' + f, { method: 'POST', body: cv.toDataURL('image/png') });
    }
  }
  cam.fov = fov0;
  cam.updateProjectionMatrix();
  return { frames: f, kills: m.kills };
}
