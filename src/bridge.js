// Aboard the light-ship: its bridge, the hub where the scattered menus live in one place. A round
// cabin of ivory and gold, a great window onto the dome floating in space, and five stations, each
// a pedestal with a hologram over it:
// - Hangar: the heroes (and their costumes, in the Store)
// - Engine room: the Ark, the lasting power
// - Star chart: the great map, the goals, the Galactic Council
// - Captain's log: the story so far, the roads at the stars, the endings seen, what's new
// - Trophy shelf: an orb for every boss broken; the collection and the boards
// It uses the map's place for views inside things (the Heart, the central sun): its own small scene
// and camera, drawn instead of the map, so the map costs nothing while you are aboard. Drag to look
// round; tap a station or its label; the Leave button goes back out. Built once, then kept, and
// prepared on the map beforehand (overworld.prewarmBridge), so boarding never waits on shaders.
import * as THREE from 'three';
import { TAU, clamp, damp, glow, softDot } from './util.js';
import { pbr, lathe, makeLightShip } from './ships.js';
import { WORLDS, STAR, ENDINGS, LIBERATED_BY, BOSSES, ENEMIES, SHIP } from './data.js';
import { shipLook, shipOwns, shipProgress, SLOTS } from './shiplook.js';
import { ESSENCE } from './bossfx.js';

const IVORY = 0xe8eef6, GOLD = 0xe0b85c;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const $ = (id) => document.getElementById(id);

// the stations, left to right round the cabin (a: their angle from straight ahead)
const STATIONS = [
  { id: 'hangar', name: 'Hangar', icon: '✦', sub: 'Your heroes and your ship', col: 0x6fe7ff, a: -1.0 },
  { id: 'engine', name: 'Engine room', icon: '◈', sub: 'The Ark: lasting power', col: 0xffb86b, a: -0.5 },
  { id: 'chart', name: 'Star chart', icon: '✧', sub: 'The Asteroid Run, the great map, your goals', col: 0xb48cff, a: 0 },
  { id: 'log', name: 'Captain’s log', icon: '✎', sub: 'The story so far', col: 0xfff2c8, a: 0.5 },
  { id: 'trophy', name: 'Trophy shelf', icon: '☠', sub: 'Every boss you have broken', col: 0xff9a5a, a: 1.0 },
];
const RING_R = 3.5; // how far the stations stand from the middle of the cabin
const ROOM_R = 7.2;

export class Bridge {
  constructor(ow) {
    this.ow = ow;
    this.app = ow.app;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030612);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    this.t = 0;
    this.yaw = 0;
    this.yawT = 0;
    this.pitch = -0.12;
    this.pointers = new Map();
    this.raycaster = new THREE.Raycaster();
    this.active = false;
    this.build();
  }

  build() {
    const sc = this.scene, mobile = this.app.isMobile;
    const ivory = pbr({ color: IVORY, roughness: 0.5, metalness: 0.2 });
    const gold = pbr({ color: GOLD, roughness: 0.4, metalness: 0.55 });
    const deck = pbr({ color: 0x1c2436, roughness: 0.35, metalness: 0.5 });
    this.mats = [ivory, gold, deck];
    sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x141a28, 1.2));
    const key = new THREE.DirectionalLight(0xfff0d8, 1.4);
    key.position.set(2, 6, 4);
    sc.add(key);
    this.lamp = new THREE.PointLight(0x9fe8ff, 18, 14, 1.6);
    this.lamp.position.set(0, 3.6, 0);
    sc.add(this.lamp);

    // ---- outside the window: stars, and the dome hanging in space
    const N = mobile ? 500 : 900, sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const d = new THREE.Vector3().randomDirection();
      if (d.z > 0.3) d.z = -d.z; // (mostly where the window looks)
      d.multiplyScalar(80 + Math.random() * 30);
      sp.set([d.x, d.y, d.z], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sc.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfe2ff, size: mobile ? 0.5 : 0.4, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false })));
    const dome = new THREE.Group();
    dome.position.set(4, 2, -34);
    sc.add(dome);
    this.dome = dome;
    const glass = new THREE.Mesh(new THREE.SphereGeometry(8, 32, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(0x6fd8ff, 0.5), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    dome.add(glass);
    const meridian = new THREE.MeshBasicMaterial({ color: glow(0x9feaff, 0.9), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(8, 0.04, 4, 48, Math.PI), meridian);
      m.rotation.y = (i / 4) * Math.PI;
      dome.add(m);
    }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(8, 0.08, 4, 64), meridian);
    rim.rotation.x = Math.PI / 2;
    dome.add(rim);
    // the flat world under the glass, and its sun
    const land = new THREE.Mesh(new THREE.CircleGeometry(7.6, 48), new THREE.MeshBasicMaterial({ color: 0x2f6fa8 }));
    land.rotation.x = -Math.PI / 2;
    dome.add(land);
    const isle = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshBasicMaterial({ color: 0x4f9a5a }));
    isle.rotation.x = -Math.PI / 2;
    isle.position.set(-1, 0.02, 0.5);
    dome.add(isle);
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0xfff0c0, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sun.scale.setScalar(3);
    sun.position.set(0, 4.5, 0);
    dome.add(sun);
    this.domeSun = sun;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(0x6fd8ff, 0.35), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(30);
    halo.position.y = 2;
    dome.add(halo);

    // ---- the cabin: a deck, a ceiling, the back wall, and the great window's frame
    const floor = new THREE.Mesh(new THREE.CircleGeometry(ROOM_R, 48), deck);
    floor.rotation.x = -Math.PI / 2;
    sc.add(floor);
    const inlay = new THREE.MeshBasicMaterial({ color: glow(GOLD, 0.9), transparent: true, opacity: 0.8 });
    for (const [r, w] of [[1.1, 0.04], [RING_R, 0.05], [ROOM_R - 0.6, 0.06]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - w, r + w, 72), inlay);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.01;
      sc.add(ring);
    }
    // a star of light in the floor, under the captain's place
    this.floorStar = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 8, 1), new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 1.2), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.floorStar.rotation.x = -Math.PI / 2;
    this.floorStar.position.y = 0.02;
    sc.add(this.floorStar);
    const ceil = new THREE.Mesh(new THREE.CircleGeometry(ROOM_R, 48), deck); // (dark, so the lamp under it does not glare)
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 4.6;
    sc.add(ceil);
    const ceilGlow = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 6, 64), new THREE.MeshBasicMaterial({ color: glow(0x9fe8ff, 1.6) }));
    ceilGlow.rotation.x = Math.PI / 2;
    ceilGlow.position.y = 4.5;
    sc.add(ceilGlow);
    // the back wall: the half of the cabin behind you (the window takes the front half)
    // (a cylinder's angle 0 is +z, behind the captain; straight ahead, through the window, is π)
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(ROOM_R, ROOM_R, 4.6, 40, 1, true, -Math.PI * 0.38, Math.PI * 0.76), ivory);
    wall.material = ivory.clone();
    wall.material.side = THREE.BackSide;
    this.mats.push(wall.material);
    wall.position.y = 2.3;
    sc.add(wall);
    // the window's frame: gold ribs across the front, a sill and a lintel
    const ribGeo = new THREE.BoxGeometry(0.12, 4.6, 0.12);
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI * 0.62 + (i / 10) * Math.PI * 1.24;
      const rib = new THREE.Mesh(ribGeo, gold);
      rib.position.set(Math.sin(a) * ROOM_R, 2.3, -Math.cos(a) * ROOM_R);
      rib.rotation.y = -a;
      sc.add(rib);
    }
    const goldIn = gold.clone();
    goldIn.side = THREE.BackSide;
    this.mats.push(goldIn);
    for (const y of [0.6, 4.2]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(ROOM_R - 0.05, ROOM_R - 0.05, 0.12, 64, 1, true, Math.PI * 0.38, Math.PI * 1.24), goldIn);
      band.position.y = y;
      sc.add(band);
    }
    // a low console under the window
    const sillM = ivory.clone();
    sillM.side = THREE.BackSide;
    this.mats.push(sillM);
    const sill = new THREE.Mesh(new THREE.CylinderGeometry(ROOM_R - 0.1, ROOM_R - 0.1, 0.55, 48, 1, true, Math.PI * 0.38, Math.PI * 1.24), sillM);
    sill.position.y = 0.27;
    sc.add(sill);

    // ---- a hologram of the ship itself, turning over the floor: it takes every new look at once
    this.placeShip();

    // ---- the stations
    const padGeo = lathe([[0, 0], [0.55, 0], [0.5, 0.12], [0.3, 0.3], [0.26, 0.85], [0.42, 0.98], [0.5, 1.05], [0, 1.05]], 24);
    this.stations = STATIONS.map((S) => {
      const g = new THREE.Group();
      g.position.set(Math.sin(S.a) * RING_R, 0, -Math.cos(S.a) * RING_R);
      g.rotation.y = -S.a;
      sc.add(g);
      g.add(new THREE.Mesh(padGeo, ivory));
      const rimM = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 6, 40), gold);
      rimM.rotation.x = Math.PI / 2;
      rimM.position.y = 1.04;
      g.add(rimM);
      // the hologram's beam and glow
      const beamMat = new THREE.MeshBasicMaterial({ color: glow(S.col, 0.8), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 1.1, 24, 1, true), beamMat);
      beam.position.y = 1.6;
      g.add(beam);
      const holo = new THREE.Group();
      holo.position.y = 1.75;
      g.add(holo);
      const hm = new THREE.MeshBasicMaterial({ color: glow(S.col, 1.5), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      this.holo(S.id, holo, hm, S.col);
      const pick = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      pick.position.y = 1.3;
      pick.userData.station = S.id;
      g.add(pick);
      const label = document.createElement('div');
      label.className = 'wlabel inner tappable bridge';
      label.innerHTML = `<b>${S.icon} ${esc(S.name)}</b><small>${esc(S.sub)}</small>`;
      label.style.display = 'none';
      label.onpointerdown = (ev) => ev.stopPropagation();
      label.onclick = (ev) => {
        ev.stopPropagation();
        this.touch(S.id);
      };
      this.ow.labels.appendChild(label);
      return { S, g, holo, beamMat, pick, label, flash: 0 };
    });
  }

  // each station's hologram, drawn in light
  holo(id, g, m, col) {
    const add = (geo, pos = [0, 0, 0], mat = m) => {
      const x = new THREE.Mesh(geo, mat);
      x.position.set(...pos);
      g.add(x);
      return x;
    };
    if (id === 'hangar') {
      // a hero, standing in the light
      add(new THREE.CapsuleGeometry(0.14, 0.34, 3, 10), [0, -0.02, 0]);
      add(new THREE.SphereGeometry(0.11, 12, 8), [0, 0.33, 0]);
      for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(0.045, 0.28, 2, 6), [s * 0.2, 0.02, 0]).rotation.z = s * 0.25;
      add(new THREE.TorusGeometry(0.17, 0.015, 4, 24), [0, 0.47, 0]).rotation.x = Math.PI / 2;
    } else if (id === 'engine') {
      // the Ark's heart: a core in two turning rings
      add(new THREE.IcosahedronGeometry(0.2, 0));
      this.engineRings = [0, 1].map((i) => add(new THREE.TorusGeometry(0.34 + i * 0.1, 0.02, 4, 40)));
    } else if (id === 'chart') {
      // a little globe of the dome, with an orbit
      const wf = new THREE.MeshBasicMaterial({ color: glow(col, 1.3), wireframe: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
      add(new THREE.SphereGeometry(0.3, 12, 8), [0, 0, 0], wf);
      add(new THREE.TorusGeometry(0.46, 0.012, 4, 48)).rotation.x = Math.PI / 2 - 0.4;
      this.chartDot = add(new THREE.SphereGeometry(0.05, 8, 6));
    } else if (id === 'log') {
      // an open book of light, its lines glowing
      for (const s of [-1, 1]) {
        const page = add(new THREE.BoxGeometry(0.32, 0.015, 0.42), [s * 0.17, 0, 0]);
        page.rotation.z = s * -0.25;
        for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.2, 0.01, 0.018), [s * 0.17, 0.03 + s * -0.04, -0.12 + k * 0.08]).rotation.z = s * -0.25;
      }
    } else if (id === 'trophy') {
      // a shelf of essence orbs: one for each kind of boss broken (dim places for the rest)
      add(new THREE.BoxGeometry(0.9, 0.03, 0.2), [0, -0.18, 0]);
      const seen = new Set(((this.app.save.seen || {}).b) || []);
      const kinds = Object.keys(BOSSES);
      const n = Math.min(kinds.length, 12);
      kinds.slice(0, n).forEach((k, i) => {
        const have = seen.has(k), E = ESSENCE[k] || { c: 0xffffff };
        const om = have ? new THREE.MeshBasicMaterial({ color: glow(E.c, 1.6) }) : new THREE.MeshBasicMaterial({ color: 0x2a3044 });
        const row = i < 6 ? 0 : 1;
        add(new THREE.SphereGeometry(0.055, 10, 8), [-0.36 + (i % 6) * 0.145, -0.1 + row * 0.16, row ? -0.02 : 0.02], om);
      });
      if (n > 6) add(new THREE.BoxGeometry(0.9, 0.025, 0.16), [0, -0.02, 0]);
    }
  }

  placeShip() {
    if (this.shipModel) {
      this.scene.remove(this.shipModel);
      this.shipModel.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    const L = makeLightShip(shipLook(this.app.save));
    L.ship.scale.setScalar(1.3);
    L.ship.position.set(0, 0.55, 0.3);
    this.scene.add(L.ship);
    this.shipModel = L.ship;
  }

  // the Hangar's ship looks: each paint, wing and trail, yours to choose, earned on the way, or for rubies
  shipHTML(S) {
    const names = { paint: 'Paint', wing: 'Wings', trail: 'Trail' };
    const cur = shipLook(S).ids;
    const chip = (slot, id, it) => {
      const own = shipOwns(S, slot, id), on = cur[slot] === id;
      const col = slot === 'paint' ? '#' + it.trim.toString(16).padStart(6, '0') : slot === 'trail' ? (it.prism ? 'linear-gradient(90deg,#ff7a7a,#ffd27a,#7dffb2,#6fe7ff,#c8a8ff)' : `rgb(${it.c.map((v) => Math.min(255, Math.round(v * 200))).join(',')})`) : '#9fe8ff';
      const sub = own ? (on ? 'In use' : 'Yours') : it.price ? '♦ ' + it.price : `🔒 ${shipProgress(S, it)}/${it.need.n}`;
      const title = own ? it.name : it.price ? `${it.name}: ${it.price} rubies` : `${it.name}: ${it.need.text}`;
      return `<button class="shipchip ${on ? 'on' : ''} ${own ? '' : 'locked'}" data-slot="${slot}" data-id="${id}" title="${esc(title)}"><i style="background:${col}"></i><b>${esc(it.name)}</b><small>${sub}</small></button>`;
    };
    return `<div class="label">Your light-ship · ♦ ${S.rubies} rubies</div>` + SLOTS.map((slot) => `<div class="shiprow"><em>${names[slot]}</em><div>${Object.entries(SHIP[slot]).map(([id, it]) => chip(slot, id, it)).join('')}</div></div>`).join('');
  }

  // a look chosen (or bought): the ship on the map and its hologram here take it at once
  pickLook(slot, id, rerender) {
    const app = this.app, S = app.save, it = SHIP[slot][id];
    if (!it) return;
    if (!shipOwns(S, slot, id)) {
      if (!it.price) return app.ui.toast(`🔒 ${it.name}: ${it.need.text} (${shipProgress(S, it)} of ${it.need.n})`, 3);
      if (S.rubies < it.price) return app.ui.toast(`${it.name} costs ♦ ${it.price}: you have ♦ ${S.rubies}`, 3);
      S.rubies -= it.price;
      S.shipOwned = [...(S.shipOwned || []), slot + ':' + id];
      app.sfx.play('rare');
      app.ui.toast(`${it.name} is yours`, 2.5);
    }
    S.shipLook = { ...(S.shipLook || {}), [slot]: id };
    app.saveNow && app.saveNow();
    if (this.ow.applyShipLook) this.ow.applyShipLook();
    this.placeShip();
    rerender();
  }

  // a station touched: its light flares and its card opens
  touch(id) {
    const st = this.stations.find((x) => x.S.id === id);
    if (st) st.flash = 1;
    this.app.sfx.play('rare');
    this.openStation(id);
  }

  // ---------------------------------------------------------------- the stations' cards
  sheet(title, sub, body, buttons, bind) {
    const ui = this.app.ui, sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    sheet.innerHTML = `<div class="sheet-head"><div><h3>${title}</h3><p>${sub}</p></div><button class="icon-btn x" id="owClose">✕</button></div>
      ${body}<div class="sheet-btns stack">${buttons}</div>`;
    $('owClose').onclick = () => ui.closeSheet();
    if (bind) bind(sheet);
    ui.show('owSheet');
  }

  openStation(id) {
    const app = this.app, ui = app.ui, S = app.save;
    if (id === 'hangar') {
      const render = () => this.sheet('✦ Hangar', 'Your heroes wait here, and your ship: choose who flies with you, and how the ship looks.',
        ui.heroPickHTML() + this.shipHTML(S), '<button class="btn ghost" id="brStore">♦ Costumes · the Store</button>',
        (sh) => {
          ui.bindHeroPick(sh, render);
          $('brStore').onclick = () => ui.openStore();
          sh.querySelectorAll('.shipchip').forEach((b) => (b.onclick = () => this.pickLook(b.dataset.slot, b.dataset.id, render)));
        });
      return render();
    }
    if (id === 'engine') {
      return this.sheet('◈ Engine room', 'The Ark’s heart: crystals turned into lasting power for every battle.',
        '', '<button class="btn primary big" id="brArk">◈ Open the Ark</button>',
        () => ($('brArk').onclick = () => ui.openArk()));
    }
    if (id === 'chart') {
      return this.sheet('✧ Star chart', 'Every world of the dome, and the way on from here.',
        '', `<button class="btn primary big" id="brRun">✈ The Asteroid Run${S.flight && S.flight.best ? ` · best ${S.flight.best} s` : ''}</button><button class="btn ghost" id="brRooms">⚔ Play with friends</button><button class="btn ghost" id="brMap">✧ The great map</button><button class="btn ghost" id="brGoals">Goals and today’s quests</button>${ui.openCouncil ? '<button class="btn ghost" id="brCouncil">⚖ The Galactic Council</button>' : ''}`,
        () => {
          $('brMap').onclick = () => {
            ui.closeSheet();
            this.ow.exitHeart();
            if (this.ow.flyOut) this.ow.flyOut();
          };
          $('brGoals').onclick = () => ui.openGoals();
          if ($('brRooms')) $('brRooms').onclick = () => this.app.rooms && this.app.rooms.openLobby();
          $('brRun').onclick = () => {
            ui.closeSheet();
            this.ow.enterFlight();
          };
          if ($('brCouncil')) $('brCouncil').onclick = () => ui.openCouncil();
        });
    }
    if (id === 'log') {
      return this.sheet('✎ Captain’s log', 'The road so far.', this.logHTML(S), '<button class="btn ghost" id="brNews">What’s new</button>',
        () => ($('brNews').onclick = () => ui.openNews(true)));
    }
    if (id === 'trophy') {
      const C = S.seen || { b: [], e: [] };
      const bosses = (C.b || []).filter((k) => BOSSES[k]).length, foes = (C.e || []).filter((k) => ENEMIES[k]).length;
      return this.sheet('☠ Trophy shelf', `Bosses broken: <b>${bosses} of ${Object.keys(BOSSES).length}</b> · foes met: <b>${foes}</b>. Each orb on the shelf is what a boss let go of when it fell.`,
        '', `<button class="btn primary big" id="brColl">☠ The collection</button>${ui.openBoard ? '<button class="btn ghost" id="brBoards">🏆 The boards</button>' : ''}`,
        () => {
          $('brColl').onclick = () => ui.openCollection();
          if ($('brBoards')) $('brBoards').onclick = () => ui.openBoard();
        });
    }
  }

  // the log: each world on the road (freed, being fought for, or still sealed), the road taken
  // inside each star, and the endings seen at the Heart of Sol
  logHTML(S) {
    const stars = S.stars || {};
    const worlds = Object.keys(LIBERATED_BY).map((id) => {
      const W = WORLDS.find((w) => w.id === id) || { name: id };
      const free = (stars[LIBERATED_BY[id]] || 0) > 0;
      const state = free ? '<em class="brfree">✓ free</em>' : W.open ? '<em class="brwar">◐ the war goes on</em>' : '<em class="brseal">🔒 sealed</em>';
      return `<li><b>${esc(W.name)}</b>${state}</li>`;
    }).join('');
    const roads = Object.keys(LIBERATED_BY).filter((w) => STAR[w]).map((w) => { // (in the order of the road)
      const a = S.align && S.align[w] && S.align[w].a;
      const name = w === 'moon' ? 'The Moon' : (WORLDS.find((x) => x.id === w) || { name: w }).name;
      return `<li><b>${esc(name)}</b><em class="${a === 'light' ? 'brlight' : a === 'shadow' ? 'brshadow' : 'brseal'}">${a === 'light' ? '○ light' : a === 'shadow' ? '● shadow' : 'not walked'}</em></li>`;
    }).join('');
    const ends = Object.entries(ENDINGS).map(([k, E]) => `<li><b>${S.endings && S.endings[k] ? esc(E.name) : '???'}</b><em class="${S.endings && S.endings[k] ? 'brfree' : 'brseal'}">${S.endings && S.endings[k] ? '✓ seen' : 'not yet'}</em></li>`).join('');
    return `<div class="label">The worlds</div><ul class="brlog">${worlds}</ul>
      <div class="label">The roads inside the stars</div><ul class="brlog">${roads}</ul>
      <div class="label">The endings at the Heart of Sol</div><ul class="brlog">${ends}</ul>`;
  }

  enter() {
    this.active = true;
    this.yaw = this.yawT = 0;
    this.app.ui.worldTitle({ name: 'Aboard the light-ship', tag: 'The bridge', lore: 'Your ship between the worlds. Every station here opens something of yours.', open: true, small: true });
    // (the title steps aside after a moment: on a phone it sits where the stations' labels are)
    clearTimeout(this.titleT);
    this.titleT = setTimeout(() => this.active && this.ow.heart === this && this.app.ui.hideWorldTitle(), 2600);
    for (const st of this.stations) st.label.style.display = '';
    this.app.ui.hint('Tap a station · drag to look round · Leave the ship to go back out', 'Tap a station');
  }

  leave() {
    this.active = false;
    for (const st of this.stations) st.label.style.display = 'none';
  }

  // ---------------------------------------------------------------- input: drag to look round, tap a station
  down(e) {
    if (e.isPrimary) this.pointers.clear();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 });
  }

  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p || this.pointers.size > 1) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    p.moved += Math.abs(dx) + Math.abs(dy);
    // (the room follows the finger, as the map does: swipe right and it slides right with you)
    const lim = this.portrait ? 0.5 : 0.75;
    this.yawT = clamp(this.yawT + dx * 0.004, -lim, lim);
    this.pitch = clamp(this.pitch + dy * 0.002, -0.35, 0.2);
  }

  up(e) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (p && p.moved < 8 && !this.pointers.size) {
      const rect = this.app.canvas.getBoundingClientRect();
      this.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), this.camera);
      const hit = this.raycaster.intersectObjects(this.stations.map((s) => s.pick), false)[0];
      if (hit) this.touch(hit.object.userData.station);
    }
  }

  wheel() { /* (the bridge does not zoom: the Leave button goes out) */ }

  resize(w, h) {
    this.camera.aspect = w / h;
    // upright on a phone the view widens, so all five stations still fit
    this.camera.fov = w < h ? 80 : 60;
    this.portrait = w < h;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    this.yaw = damp(this.yaw, this.yawT, 6, dt);
    const cam = this.camera;
    // the captain's place: back from the middle, a little raised; upright phones step further back
    // (upright, the captain stands well back, so all five stations fit across the narrow screen)
    const back = this.portrait ? 6.4 : 3.0;
    cam.position.set(0, 2.05, back);
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.dome.rotation.y = t * 0.02;
    this.domeSun.material.opacity = 0.85 + Math.sin(t * 1.3) * 0.15;
    this.floorStar.rotation.z = t * 0.2;
    if (this.shipModel) {
      this.shipModel.rotation.y = t * 0.35;
      this.shipModel.position.y = 0.55 + Math.sin(t * 1.1) * 0.06;
    }
    this.floorStar.material.opacity = 0.22 + Math.sin(t * 1.6) * 0.06;
    if (this.engineRings) {
      this.engineRings[0].rotation.set(t * 1.1, t * 0.7, 0);
      this.engineRings[1].rotation.set(-t * 0.6, 0, t * 0.9);
    }
    if (this.chartDot) this.chartDot.position.set(Math.cos(t * 0.9) * 0.46, Math.sin(t * 0.9) * 0.46 * Math.sin(0.4), Math.sin(t * 0.9) * 0.46 * Math.cos(0.4));
    const W = this.ow.vw || innerWidth, H = this.ow.vh || innerHeight, v = this._v || (this._v = new THREE.Vector3());
    for (const st of this.stations) {
      st.flash = Math.max(0, st.flash - dt * 2);
      st.holo.rotation.y = t * 0.6;
      st.holo.position.y = 1.75 + Math.sin(t * 1.2 + st.S.a * 3) * 0.05;
      st.holo.scale.setScalar(1 + st.flash * 0.35);
      st.beamMat.opacity = 0.14 + Math.sin(t * 2 + st.S.a * 5) * 0.03 + st.flash * 0.3;
      if (!this.active) continue;
      // the label over the hologram
      st.g.getWorldPosition(v);
      // (every other label a step higher, so neighbours never overlap on a narrow screen)
      v.y = 2.3 + (st.S.a * 2 % 2 ? 0.5 : 0);
      v.project(cam);
      const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      st.label.style.display = vis ? '' : 'none';
      if (vis) {
        // (kept inside the screen: a station at the edge keeps its whole label)
        const lw = st.label.offsetWidth || 120, x = clamp((v.x * 0.5 + 0.5) * W, lw / 2 + 4, W - lw / 2 - 4);
        st.label.style.transform = `translate(${x}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
      }
    }
  }

  dispose() {
    for (const st of this.stations) st.label.remove();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map && !o.isSprite) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}
