// Inside one world: zoom into a world (or Sol) and it opens up as a big map of its own, in 3D
// or as a flat 2D map. Earth is drawn from real continent outlines in the dome style: the north
// pole in the middle, Antarctica as the ice wall round the rim. Other places are generated from
// their own palette and named regions. Drag to pan, wheel or pinch to zoom; the Leave button goes out.
import * as THREE from 'three';
import { WORLDS, MISSIONS, FACTIONS, HIDDEN, RUBY, STAR, worldStagesWon, stageOpen } from './data.js';
import { TAU, clamp, damp, lerp, glow, fbm, wheelFactor, softDot } from './util.js';
import { makeLightShip } from './ships.js';
import { shipLook } from './shiplook.js';
import { outerInfo } from './outer.js';
import { crystalCluster, crystalMaterial } from './crystal.js';
import { heartbeat } from './solheart.js';
import { makeLightPath } from './lightpath.js';
import { makeRelic, relicTheme } from './relic.js';
import { buildStarInside, INSIDE_CAM } from './starinside.js';
import { noiseTexture } from './innermap.js';

const W = 800; // the map is W × W world units
const HALF = W / 2;
const H_MIN = 40, H_MAX = 520;

// ---------------------------------------------------------------- Earth, from real outlines
// [lat, lon] outlines, simplified; drawn in an azimuthal projection centred on the north pole.
export const CONTINENTS = [
  // North America
  [[71, -156], [69, -125], [70, -95], [64, -87], [58, -93], [54, -82], [60, -77], [59, -64], [52, -56], [46, -53], [44, -66], [40, -74], [35, -76], [30, -81], [25, -80], [29, -84], [29, -93], [26, -97], [19, -96], [21, -87], [15, -84], [9, -79], [8, -77], [14, -91], [19, -105], [23, -110], [31, -114], [33, -118], [38, -123], [48, -125], [55, -132], [60, -146], [57, -157], [60, -165], [66, -164]],
  // Greenland
  [[83, -35], [82, -60], [78, -72], [76, -68], [70, -54], [64, -52], [60, -44], [63, -41], [68, -32], [70, -22], [76, -19], [81, -12]],
  // South America
  [[12, -72], [11, -64], [8, -60], [5, -52], [-1, -48], [-5, -35], [-13, -38], [-23, -42], [-29, -49], [-34, -53], [-39, -62], [-42, -64], [-47, -66], [-52, -69], [-55, -67], [-54, -72], [-47, -75], [-40, -73], [-30, -71], [-18, -70], [-14, -76], [-5, -81], [-1, -80], [3, -78], [8, -77], [11, -75]],
  // Europe
  [[71, 28], [70, 20], [65, 14], [60, 5], [58, 6], [57, 8], [54, 9], [53, 5], [51, 2], [49, -1], [48, -5], [44, -1], [43, -9], [37, -9], [36, -6], [37, -2], [39, 0], [41, 3], [43, 5], [44, 9], [40, 15], [38, 16], [40, 18], [42, 14], [45, 13], [42, 19], [40, 20], [37, 22], [38, 24], [41, 26], [41, 29], [45, 29], [46, 37], [50, 40], [55, 38], [60, 30], [66, 24], [70, 32]],
  // Asia
  [[70, 32], [69, 40], [67, 45], [69, 60], [73, 70], [72, 80], [77, 104], [73, 113], [72, 130], [71, 150], [69, 161], [66, 179], [62, 179], [60, 170], [56, 162], [51, 157], [59, 155], [59, 143], [54, 137], [48, 140], [43, 135], [39, 128], [35, 127], [37, 122], [31, 122], [25, 119], [22, 114], [21, 108], [16, 108], [10, 107], [9, 105], [13, 100], [7, 100], [1, 104], [5, 101], [10, 99], [16, 98], [16, 95], [21, 92], [22, 89], [19, 85], [15, 80], [8, 77], [13, 74], [20, 73], [22, 69], [25, 62], [25, 57], [27, 56], [24, 52], [30, 48], [24, 50], [22, 59], [17, 55], [13, 44], [18, 40], [24, 38], [28, 35], [31, 32], [36, 36], [37, 27], [41, 29], [45, 29], [46, 37], [50, 40], [55, 38], [60, 30], [66, 24]],
  // Africa
  [[37, -10], [35, -6], [36, 10], [33, 11], [31, 20], [32, 32], [30, 33], [22, 37], [15, 40], [12, 43], [11, 51], [2, 46], [-4, 40], [-10, 40], [-15, 41], [-20, 35], [-25, 33], [-34, 26], [-34, 18], [-29, 16], [-22, 14], [-17, 12], [-12, 14], [-6, 12], [0, 9], [4, 8], [5, -2], [4, -8], [7, -13], [11, -16], [15, -17], [21, -17], [27, -13], [32, -9]],
  // Australia
  [[-11, 132], [-12, 137], [-17, 141], [-11, 142], [-19, 146], [-25, 153], [-32, 153], [-38, 150], [-39, 146], [-38, 140], [-35, 137], [-32, 134], [-34, 123], [-35, 117], [-32, 115], [-26, 113], [-22, 114], [-20, 119], [-15, 125], [-14, 129]],
  // Britain, Japan, Madagascar, New Zealand, the big islands of the south-east
  [[58, -5], [56, -2], [53, 0], [51, 1], [50, -5], [52, -5], [54, -3], [55, -6], [58, -7]],
  [[45, 142], [41, 141], [35, 140], [33, 131], [34, 130], [38, 138], [41, 140]],
  [[-12, 49], [-25, 47], [-25, 44], [-16, 44]],
  [[-35, 173], [-41, 175], [-46, 170], [-44, 168], [-40, 172]],
  [[5, 95], [-6, 106], [-8, 114], [-8, 125], [-3, 119], [1, 109], [4, 117], [-2, 110]],
  [[-1, 131], [-6, 141], [-10, 148], [-6, 150], [-3, 145]],
];
// lat/lon → map position: the pole at the centre, the far south at the rim
const geo = (lat, lon) => {
  const r = ((90 - lat) / 180) * HALF * 0.98, a = (lon * Math.PI) / 180;
  return [Math.sin(a) * r, Math.cos(a) * r];
};

// a thread of light's fade: bright at its foot, nothing at its top (an alpha map: white = seen)
let fadeTex = null;
function threadFade() {
  if (fadeTex) return fadeTex;
  const cv = document.createElement('canvas');
  cv.width = 4;
  cv.height = 64;
  const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#000');
  g.addColorStop(0.55, '#555');
  g.addColorStop(1, '#fff');
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 64);
  fadeTex = new THREE.CanvasTexture(cv);
  return fadeTex;
}

// The roads between stages: a ribbon of light lying on the land. Its light runs from the stage that
// opens it toward the one it opens; locked roads are dim and dotted; a road walked both ways is gold.
const ROUTE_FRAG = `uniform float uTime; uniform float uLit; uniform float uDone; uniform float uLen; uniform vec3 uC; varying vec2 vUv;
  void main(){
    float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float edge = smoothstep(0.0, 0.45, across);
    float core = smoothstep(0.6, 1.0, across);
    float ends = smoothstep(4.0, 9.0, vUv.x) * (1.0 - smoothstep(uLen - 9.0, uLen - 4.0, vUv.x));
    float d = fract(vUv.x / 11.0 - uTime * 0.5);
    float dash = smoothstep(0.0, 0.06, d) * (1.0 - smoothstep(0.42, 0.5, d));
    float dots = step(0.5, fract(vUv.x / 4.0));
    // (locked, the road is dim and dotted, but a faint slow light still flows along it: energy
    // waiting)
    float lockedA = edge * 0.16 * (0.4 + 0.6 * dots) + core * 0.75 * pow(0.5 + 0.5 * sin(vUv.x * 0.21 - uTime * 1.3), 6.0);
    float openA = edge * 0.22 + core * dash * 1.5;
    float doneA = edge * 0.3 + core * (0.7 + 0.5 * smoothstep(0.7, 1.0, fract(vUv.x / 40.0 - uTime * 0.25)));
    float a = mix(mix(lockedA, openA, uLit), doneA, uDone) * ends;
    gl_FragColor = vec4(uC * a, 1.0);
  }`;

// (the map once drew a drifting mist over the land not yet explored: noise worked out for every
// pixel of the land, the sea and every relic, which weighed on phones and read as a fault. The
// explored cells are still kept, unseen: flying low over a hidden place is how it is found)

// Earth's sky, shared by the map inside and the small Earth on the globe: the sun and the Moon
// dance along a figure-eight (the infinity path, A wide) that slowly turns. One loop a minute, one
// turn in six; when the game starts the sun stands over Giza.
export const MAP_HALF = HALF;
export function lemXZ(s, phi, A = 300) {
  const d = 1 + Math.sin(s) ** 2;
  const x = (A * Math.cos(s)) / d, z = (A * Math.sin(s) * Math.cos(s)) / d;
  return [x * Math.cos(phi) + z * Math.sin(phi), -x * Math.sin(phi) + z * Math.cos(phi)];
}
let SKY0 = null;
export function earthSky(time, out = {}) {
  if (!SKY0) {
    SKY0 = { s: 0, phi: 0 };
    const [gx, gz] = geo(30, 31);
    let best = 1e9;
    for (let s = 0; s < TAU; s += 0.05) for (let phi = 0; phi < TAU; phi += 0.1) {
      const [x, z] = lemXZ(s, phi);
      const d = Math.hypot(x - gx, z - gz);
      if (d < best) {
        best = d;
        SKY0.s = s;
        SKY0.phi = phi;
      }
    }
  }
  out.s = SKY0.s + time * (TAU / 60);
  out.phi = SKY0.phi + time * (TAU / 360);
  return out;
}
// where an Earth stage sits on the small Earth of the globe (disc radius r)
// a home world: one with stages of its own (Earth, Mars, the Moon, Venus, Maldek, Orion and every
// chapter after): its land starts under mist, hides its places, and has a grid to light
const homeWorld = (id) => { const w = WORLDS.find((x) => x.id === id); return !!(w && (w.missions || []).length && !w.under); };
// How lit a home world's grid is, from the save alone (so the world card can show it from the
// globe too). A region is lit once it is explored and every stage and hidden place in it is done.
export function gridStats(id, S) {
  const P = PLACES[id], w = WORLDS.find((x) => x.id === id);
  if (!P || !w || !w.open || !homeWorld(id)) return null;
  const N = 32, cs = W / N, hex = S.explored[id] || '';
  const bit = (x, z) => {
    const i = Math.floor((x + HALF) / cs), j = Math.floor((z + HALF) / cs);
    if (!hex || i < 0 || j < 0 || i >= N || j >= N) return 0;
    const k = j * N + i;
    return (parseInt(hex[k >> 2], 16) >> (k & 3)) & 1;
  };
  const pos = (a, b) => (P.real ? geo(a, b) : [a * HALF * 0.8, b * HALF * 0.8]);
  let disc = 0, seen = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -HALF + (i + 0.5) * cs, z = -HALF + (j + 0.5) * cs;
    if (Math.hypot(x, z) > HALF * 0.97) continue;
    disc++;
    seen += bit(x, z);
  }
  const regions = P.regions.map(([name, a, b]) => ({ name, xz: pos(a, b) }));
  const nearest = ([x, z]) => {
    let best = regions[0], d = 1e9;
    for (const R of regions) {
      const dd = Math.hypot(R.xz[0] - x, R.xz[1] - z);
      if (dd < d) {
        d = dd;
        best = R;
      }
    }
    return best.name;
  };
  const SR = P.stageRegions || {}, hid = HIDDEN[id] || [];
  const isFound = (H) => S.found.includes(id + ':' + H.id);
  // (a panic stage is never needed: found, it counts as done for the grid)
  const isDone = (H) => isFound(H) && (H.kind === 'panic' || (MISSIONS[H.id] ? (S.stars[H.id] || 0) > 0 : S.solved.includes(id + ':' + H.id)));
  const lit = new Set();
  for (const R of regions) {
    if (!bit(...R.xz)) continue;
    if (w.missions.some((mid) => SR[mid] === R.name && !((S.stars[mid] || 0) > 0))) continue;
    if (hid.some((H) => nearest(H.ll ? geo(...H.ll) : pos(...H.at)) === R.name && !isDone(H))) continue;
    lit.add(R.name);
  }
  return {
    pct: Math.round((lit.size / regions.length) * 100), lit, regions: regions.length, explored: disc ? seen / disc : 0,
    found: hid.filter(isFound).length, done: hid.filter(isDone).length, hidden: hid.length,
  };
}

export function earthSiteXZ(mid, r) {
  const ll = PLACES.earth.sites[mid];
  return ll ? geo(...ll).map((v) => (v * r) / HALF) : [0, 0];
}

// Earth's continents, white on black, in the dome projection (mirror: reversed, as the Moon shows them)
export function earthMapCanvas(N = 512, mirror = false) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const x = cv.getContext('2d');
  const toPx = (wx, wz) => [((wx + HALF) / W) * N, ((wz + HALF) / W) * N];
  x.fillStyle = '#000';
  x.fillRect(0, 0, N, N);
  x.fillStyle = '#fff';
  for (const poly of CONTINENTS) {
    x.beginPath();
    poly.forEach(([la, lo], i) => {
      const [px, py] = toPx(...geo(la, mirror ? -lo : lo));
      if (i) x.lineTo(px, py);
      else x.moveTo(px, py);
    });
    x.closePath();
    x.fill();
  }
  x.beginPath();
  x.arc(N / 2, N / 2, (N / 2) * 0.99, 0, TAU);
  x.arc(N / 2, N / 2, (N / 2) * 0.86, 0, TAU, true);
  x.fill();
  const b = document.createElement('canvas');
  b.width = b.height = N;
  const bx = b.getContext('2d');
  bx.filter = 'blur(2px)';
  bx.drawImage(cv, 0, 0);
  return b;
}

// named places per world: [name, lat, lon] for Earth, [name, x, z] (in -1..1) for the rest
const PLACES = {
  earth: {
    sea: 0.5, real: true,
    regions: [['Arctic Centre', 88, 0], ['Europe', 52, 15], ['Asia', 50, 95], ['Africa', 6, 20], ['The Americas', 40, -100], ['South America', -12, -58], ['Australia', -25, 134], ['Atlantic', 25, -42], ['Pacific', 10, -150], ['The Ice Wall', -78, 60]],
    sites: { E1: [30, 31], E2: [-72, -10], E3: [31, -38] },
    stageRegions: { E1: 'Africa', E2: 'The Ice Wall', E3: 'Atlantic' }, // where each stage belongs
  },
  mars: { sea: 0.62, regions: [['Cydonia', -0.35, -0.3], ['Olympus Mons', 0.45, -0.2], ['Valles Marineris', 0.1, 0.25], ['Hellas Basin', -0.4, 0.5], ['Elysium', 0.6, 0.45]], stageRegions: { M1: 'Cydonia', M2: 'Olympus Mons', M3: 'Valles Marineris' } },
  moon: { sea: 0.5, real: true, mirror: true, regions: [['The Glass Pole', 88, 0], ['Silver Europe', 52, 15], ['Silver Asia', 50, 95], ['Silver Africa', 6, 20], ['Silver Americas', 40, -100], ['The Far Side Bases', -30, 150]],
    sites: { L1: [-20, 138], L2: [-36, 156], L3: [-27, 174] }, stageRegions: { L1: 'The Far Side Bases', L2: 'The Far Side Bases', L3: 'The Far Side Bases' } },
  saturn: { sea: 0.4, regions: [['The Hexagon', 0, 0], ['Ring Citadel', 0.55, -0.35], ['Council Hall', -0.45, 0.3], ['Titan Gate', 0.3, 0.6]],
    stageRegions: { S1: 'The Hexagon', S2: 'Titan Gate', S3: 'Council Hall' } },
  // (between the shards no water: the dust of the broken world, violet over the dark)
  maldek: { sea: 0.3, deep: 0x0a0618, shallow: 0x6a4ab8, regions: [['The Shattered Belt', 0, 0], ['Core Fragment', -0.4, -0.2], ['Remnant Fleets', 0.5, 0.4]],
    stageRegions: { B1: 'The Shattered Belt', B2: 'Remnant Fleets', B3: 'Core Fragment' } },
  venus: { sea: 0.55, regions: [['Cloud Cities', 0.1, -0.2], ['Sentinel Towers', -0.45, 0.3], ['Golden Plains', 0.5, 0.45]],
    stageRegions: { V1: 'Cloud Cities', V2: 'Sentinel Towers', V3: 'Golden Plains' } },
  pleiades: { sea: 0.35, regions: [['Alcyone', 0, 0], ['Maia', 0.5, -0.3], ['Electra', -0.5, -0.3], ['Taygete', 0.45, 0.45], ['Merope', -0.45, 0.45], ['Celaeno', 0, -0.6], ['Sterope', 0, 0.65]],
    stageRegions: { P1: 'Alcyone', P2: 'Maia', P3: 'Electra' } },
  // (seven places, as the Pleiades: the three stages, and room for the hidden ones still to come)
  sirius: { sea: 0.5, regions: [['The Still Reef', 0, 0], ['The Drowned Docks', 0.5, -0.3], ['Sirius B Hollow', -0.5, -0.3], ['Sirius A Peak', 0, -0.62], ['The Warden Gate', -0.45, 0.45], ['The Singing Caves', 0.45, 0.45], ['The Tide Pens', 0, 0.65]],
    stageRegions: { T1: 'The Still Reef', T2: 'The Drowned Docks', T3: 'Sirius B Hollow' } },
  orion: { sea: 0.5, regions: [['Alnitak', -0.4, 0.1], ['Alnilam', 0, 0], ['Mintaka', 0.4, -0.1], ['Syndicate Docks', 0.3, 0.55]],
    stageRegions: { O1: 'Syndicate Docks', O2: 'Alnitak', O3: 'Alnilam' } },
  // (seven places: the three stages, and room for the hidden ones still to come)
  draco: { sea: 0.6, regions: [['The Frost Gate', 0, 0.55], ['The Spire of Scales', 0.5, -0.2], ['The Cold Throne', 0, -0.45], ['The Hatcheries', -0.5, 0.25], ['The War-Forges', 0.55, 0.4], ['Shed Skins', -0.5, -0.4], ['The Signal Well', -0.05, 0.05]],
    stageRegions: { D1: 'The Frost Gate', D2: 'The Spire of Scales', D3: 'The Cold Throne' } },
  // (seven places: the three stages, and the hidden ones)
  lyra: { sea: 0.45, regions: [['Vega Shore', 0.3, 0.5], ['The Elder Arches', 0.6, -0.4], ['The Harp of Vega', -0.2, -0.5], ['The First Harbour', -0.5, 0.35], ['The Silencer’s Hall', 0.55, 0.45], ['The Silent Choir', -0.05, 0.08], ['The Hall of Strings', -0.5, -0.4]],
    stageRegions: { H1: 'Vega Shore', H2: 'The Elder Arches', H3: 'The Harp of Vega' } },
  arcturus: { sea: 0.44, regions: [['The Mending Steps', 0.3, 0.5], ['The Fevered Wards', 0.6, -0.35], ['The Heart of Healing', -0.2, -0.5], ['The Infirmary Cells', -0.5, 0.35], ['The Abbot’s Crypt', 0.55, 0.45], ['The Quarantine Hall', -0.05, 0.06], ['The First Remedy', -0.5, -0.4]],
    stageRegions: { A1: 'The Mending Steps', A2: 'The Fevered Wards', A3: 'The Heart of Healing' } },
  antares: { sea: 0.4, deep: 0x2a0804, shallow: 0xff6a1a, regions: [['The Ember Fields', 0.3, 0.5], ['The Brood Furnace', 0.6, -0.35], ['The Heart of Antares', -0.2, -0.5], ['The Ash Shelters', -0.5, 0.35], ['The Slag Throne', 0.55, 0.45], ['The Dark Hold', -0.05, 0.06], ['The Last Ember', -0.5, -0.4]],
    stageRegions: { G1: 'The Ember Fields', G2: 'The Brood Furnace', G3: 'The Heart of Antares' } },
  nibiru: { sea: 0.65, regions: [["The Wanderer's Throne", 0, 0], ['Red Wastes', -0.5, 0.3], ['Rift Gate', 0.55, -0.4]],
    stageRegions: { N1: 'Red Wastes', N2: 'Rift Gate', N3: "The Wanderer's Throne" } },
  inner: { sea: 0.45, regions: [['The Vortex Road', 0, 0], ['Glowing Caves', -0.4, 0.3], ['Root Halls', 0.4, -0.3]] },
  crystal: { sea: 0.45, regions: [['The Singing Spire', 0, 0], ['Light-Forges', 0.45, 0.3], ['Prism Fields', -0.45, -0.25]] },
  giants: { sea: 0.4, regions: [['The Great Hall', 0, 0], ['Sleeping Titans', -0.45, 0.35], ['Colossal Gate', 0.5, -0.3]] },
  telepaths: { sea: 0.5, regions: [['The Quiet Garden', 0, 0], ['Spore Valley', 0.4, 0.4], ['Mirror Lake', -0.45, -0.2]] },
  keepers: { sea: 0.35, regions: [['Deepwood Heart', 0, 0], ['Hidden Trails', -0.45, 0.3], ['Old Roots', 0.45, -0.35]] },
  raptors: { sea: 0.55, regions: [['Bone Towers', 0, 0], ['Night Hunts', 0.45, 0.35], ['The Warrens', -0.4, -0.3]] },
  sol: { sea: 0.66, regions: [['The Eclipse Ring', 0, 0], ['Corona Gate', 0.5, -0.35], ['Stargate Core', -0.45, 0.35]] },
};
// Sol: dark obsidian isles over a sea of light
const SOL_PAL = [0xff9a3a, 0x3a2a3a, 0x241a28, 0x3c2c44, 0xffb070, 0.66];

const _starGold = new THREE.Color(0xffd27a);
const _starWhite = new THREE.Color(0xeef8ff), _starCrimson = new THREE.Color(0xff2a48);

// the rays a world's star shines with: long and short spikes of light round a bright middle, drawn
// once in white (each star tints its own)
let _rays = null;
function starRays() {
  if (_rays) return _rays;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), h = S / 2;
  g.globalCompositeOperation = 'lighter';
  const core = g.createRadialGradient(h, h, 0, h, h, h * 0.32);
  core.addColorStop(0, 'rgba(255,255,255,0.9)');
  core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, long = i % 3 === 0, len = h * (long ? 0.98 : i % 3 === 1 ? 0.62 : 0.45), w = long ? 5 : 3;
    g.save();
    g.translate(h, h);
    g.rotate(a);
    const gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, -w);
    g.lineTo(len, 0);
    g.lineTo(0, w);
    g.closePath();
    g.fill();
    g.restore();
  }
  _rays = new THREE.CanvasTexture(c);
  _rays.colorSpace = THREE.SRGBColorSpace;
  return _rays;
}

export class WorldMap {
  constructor(ow, id, deps) {
    this.ow = ow;
    this.app = ow.app;
    this.id = id;
    this.deps = deps;
    this.w = WORLDS.find((x) => x.id === id) || { id: 'sol', name: 'Sol', open: false, lore: 'The black sun. A stargate to every dome. Something beats at its heart.' };
    this.P = PLACES[id] || PLACES.mars;
    this.O = String(id).startsWith('outer:') ? outerInfo(id) : null;
    if (this.O) {
      const T = this.O.T, spots = [[-0.35, -0.3], [0.45, -0.2], [0.1, 0.38], [-0.42, 0.45]];
      this.w = { id, name: this.O.name, open: false, lore: this.O.teaser, tag: T.dome };
      this.P = { sea: T.sea, regions: T.regions.map((n, i) => [n, ...spots[i % spots.length]]) };
      // seen from afar (you are not in that dome) it is only a scan; names are known once you have landed there
      this.scan = ow.atDome !== this.O.di;
      this.known = ow.app.save.landed.includes(this.O.di);
    }
    this.t = 0;
    this.mode2d = false;
    // a seed from the whole id, so every world (each dome world too) has its own land
    let h = 7;
    for (const ch of String(id)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
    this.seed = h;
    this.so = (h % 1000) / 37;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 1, 4000);
    this.focus = new THREE.Vector3();
    this.focusTarget = new THREE.Vector3();
    this.h = H_MAX;
    this.hTarget = 330;
    this.pointers = new Map();
    this.glide = new THREE.Vector2(); // the map's glide after a drag (world units a second)
    this._gv = new THREE.Vector2();
    this._gp = new THREE.Vector2();
    this._zp = new THREE.Vector3();
    this._ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.raycaster = new THREE.Raycaster();
    this.labels = [];
    this.pins = [];
    // the view: turn (yaw) and tilt (pitch) as well as pan and zoom
    this.yaw = 0;
    this.tilt = 0.95;
    this.spin = { y: 0, p: 0 };
    this.build();
  }

  // a point on the turning infinity path: parameter s along it, the whole figure turned by phi
  lemPos(s, phi, out) {
    const A = this.dn.A, d = 1 + Math.sin(s) ** 2;
    const x = (A * Math.cos(s)) / d, z = (A * Math.sin(s) * Math.cos(s)) / d;
    return out.set(x * Math.cos(phi) + z * Math.sin(phi), -x * Math.sin(phi) + z * Math.cos(phi));
  }

  // lat/lon on this world's map (the Moon shows the Earth reversed)
  gp(la, lo) {
    return geo(la, this.P.mirror ? -lo : lo);
  }

  pal() {
    if (this.O) return this.O.T.pal;
    if (this.id === 'sol') return SOL_PAL;
    return this.deps.PAL[this.id] || this.deps.PAL.moon;
  }

  // ---------------------------------------------------------------- the land mask
  // white = land; drawn on a canvas, then blurred so coasts are soft
  makeMask() {
    const N = 1024, cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const x = cv.getContext('2d');
    const toPx = (wx, wz) => [((wx + HALF) / W) * N, ((wz + HALF) / W) * N];
    x.fillStyle = '#000';
    x.fillRect(0, 0, N, N);
    x.fillStyle = '#fff';
    if (this.P.real) {
      for (const poly of CONTINENTS) {
        x.beginPath();
        poly.forEach(([la, lo], i) => {
          const [px, py] = toPx(...this.gp(la, lo));
          if (i) x.lineTo(px, py);
          else x.moveTo(px, py);
        });
        x.closePath();
        x.fill();
      }
      // Antarctica: the ice wall all round the rim
      x.beginPath();
      x.arc(N / 2, N / 2, (N / 2) * 0.99, 0, TAU);
      x.arc(N / 2, N / 2, (N / 2) * 0.86, 0, TAU, true);
      x.fill();
      // sunken Atlantis: a small isle in the Atlantic
      if (!this.P.mirror) {
        const [ax, az] = toPx(...geo(31, -38));
        x.beginPath();
        x.arc(ax, az, 14, 0, TAU);
        x.fill();
      }
    } else {
      // generated land: warped noise, cut at this world's sea level, faded at the rim
      // (computed at half resolution, then scaled up: the blur hides the difference)
      const G = 512, small = document.createElement('canvas');
      small.width = small.height = G;
      const sx = small.getContext('2d');
      const img = sx.createImageData(G, G), d = img.data;
      const seed = this.seed % 97;
      for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
        const u = i / G - 0.5, v = j / G - 0.5, r = Math.hypot(u, v) * 2;
        const wx = fbm(u * 3 + seed, v * 3, 3) * 1.4, wz = fbm(u * 3, v * 3 - seed, 3) * 1.4;
        let n = fbm(u * 4 + wx + seed, v * 4 + wz, 5);
        n -= Math.max(0, r - 0.7) * 1.2; // the sea at the edge
        const on = n > 1 - this.P.sea * 1.05 ? 255 : 0;
        const k = (j * G + i) * 4;
        d[k] = d[k + 1] = d[k + 2] = on;
        d[k + 3] = 255;
      }
      sx.putImageData(img, 0, 0);
      x.drawImage(small, 0, 0, N, N);
      // make sure each named region stands on land
      for (const [, rx, rz] of this.P.regions) {
        const [px, py] = toPx(rx * HALF * 0.8, rz * HALF * 0.8);
        x.beginPath();
        x.arc(px, py, 52, 0, TAU);
        x.fill();
      }
      // a hidden place that asks for it gets an isle of its own (Maldek's shards are few and far:
      // a site there could find no land near where it was meant to be)
      for (const H of HIDDEN[this.id] || []) {
        if (!H.isle || !H.at) continue;
        const [px, py] = toPx(H.at[0] * HALF * 0.8, H.at[1] * HALF * 0.8);
        x.beginPath();
        x.arc(px, py, 30, 0, TAU);
        x.fill();
      }
    }
    // soften the coasts
    const b = document.createElement('canvas');
    b.width = b.height = N;
    const bx = b.getContext('2d');
    bx.filter = 'blur(5px)';
    bx.drawImage(cv, 0, 0);
    this.maskCanvas = b;
    this.mask = bx.getImageData(0, 0, N, N).data;
    this.maskN = N;
  }

  // The picture of the shallows the sea reads, made once from the land mask: red, the coast as it
  // is; green, a little blurred (the surf hugs it); blue, much blurred (the lagoons spread round it).
  // One read of it per pixel, where the sea used to read the mask eight times and work out a
  // noise sum besides.
  shoreTexture() {
    const S = 512;
    const layer = (blur) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const x = cv.getContext('2d');
      x.fillStyle = '#000';
      x.fillRect(0, 0, S, S);
      x.filter = blur ? `blur(${blur}px)` : 'none';
      x.drawImage(this.maskCanvas, 0, 0, S, S);
      return x.getImageData(0, 0, S, S).data;
    };
    const a = layer(0), n = layer(3), w = layer(14), data = new Uint8Array(S * S * 4);
    // (rows turned over: the picture's first row is the map's far edge, as the canvas texture had it)
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const s = (j * S + i) * 4, d = ((S - 1 - j) * S + i) * 4;
      data[d] = a[s];
      data[d + 1] = n[s];
      data[d + 2] = w[s];
      data[d + 3] = 255;
    }
    const t = new THREE.DataTexture(data, S, S);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  // The land's colour, worked out for every pixel from its height: the beach (darker where the
  // sea wets it), then lowland into upland into rock into the peaks, blended and mottled, with
  // the edges of the bands wandering a little. (Worked out at the land's points, every band
  // edge followed the steps of the land's grid.) The fog of war is drawn here too, if the world
  // has one (it is built before the land is first drawn).
  terrainPatch(mat, pal) {
    const U = {
      uNoise: { value: noiseTexture() }, uSO: { value: (this.so % 1) },
      uSand: { value: pal[1].clone() }, uHigh: { value: pal[3].clone() }, uPeak: { value: pal[4].clone() },
      uRock: { value: pal[3].clone().lerp(new THREE.Color(0x857a68), 0.65) }, uIce: { value: new THREE.Color(0xeef4f8) },
      uShore: { value: this.shoreTex },
    };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute float aIce; varying float vIce; varying vec3 vTP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vIce = aIce; vTP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uNoise; uniform sampler2D uShore; uniform float uSO; uniform vec3 uSand; uniform vec3 uHigh; uniform vec3 uPeak; uniform vec3 uRock; uniform vec3 uIce; varying float vIce; varying vec3 vTP;\n'
        + sh.fragmentShader.replace('#include <color_fragment>', `
          // (the land stops where the outline of the coasts says sea: the sea, cut where it says land,
          // fills the rest; so the shore is the outline's curve on every screen)
          vec2 muv = vec2((vTP.x + ${HALF.toFixed(1)}) / ${W.toFixed(1)}, 1.0 - (vTP.z + ${HALF.toFixed(1)}) / ${W.toFixed(1)});
          if (max(abs(muv.x - 0.5), abs(muv.y - 0.5)) < 0.5 && texture2D(uShore, muv).r < 0.27) discard;
          float y = vTP.y;
          float n = texture2D(uNoise, vTP.xz * 0.0045 + uSO).r * 0.6 + texture2D(uNoise, vTP.xz * 0.019 - uSO).g * 0.4;
          vec3 tc = uSand * (0.72 + 0.28 * smoothstep(-0.4, 1.2, y));
          if (y > 1.0) {
            float yy = y + (n - 0.5) * 4.0;
            tc = mix(tc, vColor.rgb, smoothstep(1.2, 2.6, y));
            tc = mix(tc, uHigh, smoothstep(7.0, 11.5, yy));
            tc = mix(tc, uRock, smoothstep(13.0, 17.0, yy));
            tc = mix(tc, uPeak, smoothstep(18.5, 22.0, yy));
            tc *= 0.84 + n * 0.34;
          }
          tc = mix(tc, uIce, vIce * smoothstep(0.2, 0.8, y));
          diffuseColor.rgb *= tc;`);
    };
    mat.customProgramCacheKey = () => 'terrain';
  }

  maskAt(wx, wz) {
    const N = this.maskN, M = this.mask;
    const fx = clamp(((wx + HALF) / W) * N - 0.5, 0, N - 1.001), fz = clamp(((wz + HALF) / W) * N - 0.5, 0, N - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const at = (a, b) => M[(b * N + a) * 4] / 255;
    return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
  }

  heightAt(wx, wz) {
    const m = this.maskAt(wx, wz);
    // (the sea floor slopes up to the beach, rather than stepping: so the shore, where the land
    // meets the water, follows the coast's own curve instead of the steps of the land's grid)
    if (m < 0.35) {
      const k = clamp((m - 0.12) / 0.23, 0, 1);
      return -2 + 2.6 * k * k * (3 - 2 * k);
    }
    const k = (m - 0.35) / 0.65;
    const n = fbm(wx * 0.012 + 3 + this.so, wz * 0.012 - 7, 5);
    const ridge = 1 - Math.abs(fbm(wx * 0.02 - this.so, wz * 0.02 + 11, 3) * 2 - 1);
    return 0.6 + k * (n * 7 + Math.pow(ridge, 3) * 18);
  }

  // ---------------------------------------------------------------- building the world
  build() {
    const sc = this.scene, pal = this.pal().map((c, i) => (i < 5 ? new THREE.Color(c) : c));
    const sol = this.id === 'sol';
    const lum = !!this.P.mirror; // the Moon: a luminary of silver plasma
    const T = this.O && this.O.T;
    const skyC = T ? T.sky : sol ? 0x120a10 : lum ? 0x04060e : 0x0b1626;
    sc.background = new THREE.Color(skyC);
    sc.fog = new THREE.FogExp2(T || lum ? skyC : sol ? 0x1a0e14 : 0x0b1626, 0.0009);
    const hemi = new THREE.HemisphereLight(sol ? 0xffc890 : lum ? 0xbcd4ff : 0xdcecff, sol ? 0x2a1010 : lum ? 0x10182a : 0x223344, 1.0);
    sc.add(hemi);
    const sun = new THREE.DirectionalLight(lum ? 0xcfe0ff : 0xfff1d6, lum ? 1.3 : 2.0);
    sun.position.set(-260, 420, 200);
    sc.add(sun);
    // Earth has day and night. The sun and the Moon are lamps over the map: they dance along a
    // figure-eight (the infinity path) that slowly turns round the pole. Under the sun it is day;
    // everywhere else is night, with a silver pool of light under the Moon. Each throws a cone of
    // light, and the edge of the ground it lights glows.
    if (this.id === 'earth') {
      hemi.intensity = 0.16;
      sun.intensity = 0.08;
      const sl = new THREE.SpotLight(0xfff1d6, 4.2, 0, 0.64, 0.4, 0);
      const ml = new THREE.SpotLight(0x9fb8ff, 0.9, 0, 0.62, 0.7, 0);
      sc.add(sl, sl.target, ml, ml.target);
      const sunBall = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: glow(0xffe0a0, 4), fog: false }));
      const moonBall = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: glow(0xd8e4ff, 2.2), fog: false }));
      const cone = (top, bottom, h, col, op) => {
        // a soft shaft of light: brightest near the lamp and along its edges, fading toward the ground
        const mat = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
          uniforms: { uC: { value: new THREE.Color(col) }, uOp: { value: op } },
          vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
          fragmentShader: 'uniform vec3 uC; uniform float uOp; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.5); float a = uOp * (0.15 + 0.85 * pow(vUv.y, 1.6)) * (0.35 + edge); gl_FragColor = vec4(uC * a, 1.0); }',
        });
        const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, 56, 1, true), mat);
        m.userData.h = h;
        return m;
      };
      const sunCone = cone(8, 205, 140, 0xffd890, 0.03), moonCone = cone(5, 150, 120, 0x9fb8ff, 0.025);
      // the infinity path itself, faintly drawn in the sky
      const A = 300, pts = [];
      for (let i = 0; i <= 240; i++) {
        const s = (i / 240) * TAU, d = 1 + Math.sin(s) ** 2;
        pts.push(new THREE.Vector3((A * Math.cos(s)) / d, 0, (A * Math.sin(s) * Math.cos(s)) / d));
      }
      const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: glow(0xffe6b0, 1.2), transparent: true, opacity: 0.35, fog: false }));
      path.position.y = 130;
      sc.add(sunBall, moonBall, sunCone, moonCone, path);
      this.dn = { sl, ml, sunBall, moonBall, sunCone, moonCone, path, A, s: 0, phi: 0 };
      // start with the sun over Giza, where the first battle is
      const [gx, gz] = geo(30, 31), p = new THREE.Vector2();
      let best = 1e9;
      for (let s = 0; s < TAU; s += 0.05) for (let phi = 0; phi < TAU; phi += 0.1) {
        this.lemPos(s, phi, p);
        const d = Math.hypot(p.x - gx, p.y - gz);
        if (d < best) {
          best = d;
          this.dn.s = s;
          this.dn.phi = phi;
        }
      }
    }
    this.makeMask();
    // (the picture of the coasts: the sea reads it, and the land too, so both cut the shore from the
    // smooth outline rather than from the land's grid)
    this.shoreTex = this.shoreTexture();

    // the terrain
    const segs = (this.segs = this.app.isMobile ? 170 : 300);
    const g = new THREE.PlaneGeometry(W, W, segs, segs).rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), iceA = new Float32Array(pos.count), c = new THREE.Color();
    const sand = new THREE.Color(0xd9be82), jungle = new THREE.Color(0x2a7a34);
    // each point of the land carries only its lowland colour (Earth's deserts and jungles in it)
    // and how icy it is; the bands by height are worked out per pixel (see terrainPatch)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = this.heightAt(x, z);
      pos.setY(i, y);
      const r = Math.hypot(x, z) / HALF;
      c.copy(pal[2]);
      if (this.P.real && !lum) {
        // Earth's climate bands: snow at the pole and on the ice wall, sand in the dry belts
        const lat = 90 - (r / 0.98) * 180;
        const dry = (lat > 14 && lat < 36) || (lat < -18 && lat > -32);
        const n2 = fbm(x * 0.02 + 40, z * 0.02, 3);
        if (dry && y < 15 && n2 > 0.38) c.lerp(sand, clamp((n2 - 0.38) * 4, 0, 0.9));
        if (lat > 8 && lat < 14 && y < 8) c.lerp(sand, 0.35);
        if (Math.abs(lat) < 10 && y < 8) c.lerp(jungle, 0.5);
        if (r < 0.12 || r > 0.84 || lat > 66) iceA[i] = 0.85;
      }
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aIce', new THREE.BufferAttribute(iceA, 1));
    g.computeVertexNormals();
    // (smooth shading: lit face by face, the land's grid showed as a mosaic of squares)
    const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, emissive: lum ? 0x18223a : 0x000000 });
    this.terrainPatch(landMat, pal);
    sc.add(new THREE.Mesh(g, landMat));

    // the sea: lagoons round every coast, surf rolling off the shores, ripples and the glitter of
    // the light on them (one read of the picture of the shallows, three of a small noise picture),
    // and the map grid
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uMask: { value: this.shoreTex }, uNoise: { value: noiseTexture() }, u2D: { value: 0 }, uDeep: { value: new THREE.Color(T ? T.deep : sol ? 0xff6a1a : lum ? 0x0c1430 : this.P?.deep ?? 0x082848) }, uShallow: { value: new THREE.Color(T ? T.shallow : sol ? 0xffd07a : lum ? 0x8fb4ff : this.P?.shallow ?? 0x1f8fa0) },
        uSun: { value: new THREE.Vector2() }, uMoonP: { value: new THREE.Vector2() }, uDN: { value: this.dn ? 1 : 0 }, uLightDir: { value: sun.position.clone().normalize() } },
      vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vP = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; uniform sampler2D uMask; uniform sampler2D uNoise; uniform float u2D; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec2 uSun; uniform vec2 uMoonP; uniform float uDN; uniform vec3 uLightDir; varying vec3 vP; varying vec2 vUv;
        void main(){
          vec4 sh = texture2D(uMask, vUv);
          float m = sh.r, near = sh.g, wide = sh.b;
          // (no sea over the land: the land itself is cut where the outline says sea, so the coast is
          // the outline's own curve, never the steps of the land's grid, nor the two flickering
          // through each other where a beach lies almost at the water's height)
          if (m > 0.29 && max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)) < 0.5) discard;
          // ripples: two layers of the noise picture drifting across each other
          vec2 q = vP.xz * 0.012;
          float n1 = texture2D(uNoise, q + vec2(uTime * 0.011, uTime * 0.006)).r;
          float n2 = texture2D(uNoise, q * 2.3 + vec2(-uTime * 0.014, uTime * 0.009)).g;
          float w = n1 * 0.6 + n2 * 0.4;
          float caust = pow(max(0.0, 1.0 - abs(w - 0.5) * 2.0), 6.0);
          // deep water, the lagoons round every coast, palest right at the beach
          vec3 c = mix(uDeep, uShallow, smoothstep(0.0, 0.42, wide) * 0.72);
          c = mix(c, mix(uShallow, vec3(0.85, 0.95, 0.95), 0.12), smoothstep(0.08, 0.32, near) * 0.45);
          c += uShallow * caust * (0.1 + wide * 0.22);
          // the surf: lines of foam that roll out from each shore and break up as they go (the
          // shore itself lies where the land mask is about 0.27)
          float band = smoothstep(0.09, 0.17, m) * (1.0 - smoothstep(0.23, 0.28, m));
          float roll = smoothstep(0.62, 0.95, 0.5 + 0.5 * sin(m * 48.0 - uTime * 1.5 + w * 5.0));
          float foam = band * (0.2 + 0.8 * roll) * smoothstep(0.32, 0.62, w + m * 1.2);
          c = mix(c, vec3(0.9, 0.97, 1.0), foam * 0.45);
          // glitter: the light caught on the ripples (small quick wavelets for the sparkle)
          vec3 V = normalize(cameraPosition - vP);
          vec2 fine = texture2D(uNoise, q * 9.0 + vec2(uTime * 0.05, -uTime * 0.035)).rg - 0.5;
          vec3 N = normalize(vec3((n1 - 0.5) * 0.3 + fine.x * 0.5, 1.0, (n2 - 0.5) * 0.3 + fine.y * 0.5));
          float rl = max(dot(reflect(-V, N), uLightDir), 0.0);
          c += vec3(1.0, 0.94, 0.8) * (pow(rl, 400.0) * 1.0 + pow(rl, 30.0) * 0.03) * (1.0 - foam);
          // the map grid: rings and meridians, stronger in the 2D view
          float r = length(vP.xz) / ${HALF.toFixed(1)};
          float ang = atan(vP.z, vP.x);
          float g = (1.0 - smoothstep(0.0, 0.012, abs(fract(r * 6.0 + 0.5) - 0.5))) + (1.0 - smoothstep(0.0, 0.02, abs(fract(ang / 6.2831853 * 12.0 + 0.5) - 0.5))) * step(0.08, r);
          c += vec3(0.6, 0.85, 1.0) * g * (0.05 + u2D * 0.12) * (1.0 - smoothstep(0.98, 1.0, r));
          // day under the sun, night elsewhere, a silver pool of moonlight on the night side
          float day = 1.0 - smoothstep(150.0, 235.0, length(vP.xz - uSun));
          float moonL = 1.0 - smoothstep(40.0, 220.0, length(vP.xz - uMoonP));
          c = mix(c, c * mix(0.1, 1.0, day) + vec3(0.05, 0.08, 0.17) * moonL * (1.0 - day), uDN);
          float sunEdge = exp(-pow((length(vP.xz - uSun) - 205.0) / 5.0, 2.0));
          float moonEdge = exp(-pow((length(vP.xz - uMoonP) - 150.0) / 4.0, 2.0));
          c += (vec3(1.0, 0.8, 0.45) * sunEdge * 0.45 + vec3(0.55, 0.7, 1.0) * moonEdge * 0.3 * (1.0 - day)) * uDN;
          c = mix(c, vec3(0.03, 0.05, 0.1), smoothstep(0.995, 1.02, r));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(W * 4, W * 4).rotateX(-Math.PI / 2), this.seaMat);
    // the plane is bigger than the map: rescale its uv so the mask lines up with the land
    const uv = sea.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * 4 + 0.5, (uv.getY(i) - 0.5) * 4 + 0.5);
    sea.position.y = 0;
    sc.add(sea);

    this.scatter(pal);
    this.places();
    if (this.O) this.buildSignal();
    this.buildFog();
    this.linkRelics();
    // your light-ship, over the land
    const L = makeLightShip(shipLook(this.ow.app.save));
    L.ship.scale.setScalar(10);
    sc.add(L.ship);
    this.ship = L.ship;
    this.shipBody = L.body;
  }

  // forests, rocks and crystals where the land allows: thousands of them, instanced
  scatter(pal) {
    const sc = this.scene, n = this.app.isMobile ? 1400 : 2600;
    const crystal = ['crystal', 'pleiades', 'sirius', 'sol', 'moon'].includes(this.id) || (this.O && this.O.T.key === 'violet');
    const crystalCol = { moon: 0xd8e4ff, sol: 0xffb070, pleiades: 0x9fc4ff, sirius: 0xbfeaff }[this.id] || (this.O ? 0xb08aff : 0x9ff0ff);
    const tree = new THREE.InstancedMesh(crystal ? crystalCluster(5, 3, 3.4) : new THREE.ConeGeometry(1, 2.6, 6), crystal ? crystalMaterial(crystalCol, 1) : new THREE.MeshStandardMaterial({ color: pal[3].clone().lerp(new THREE.Color(0x1f4a24), 0.5), roughness: 0.8, flatShading: true }), n);
    const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: pal[3].clone().multiplyScalar(0.8), roughness: 0.95, flatShading: true }), Math.floor(n / 3));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let ti = 0, ri = 0, seed = 12345;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < n * 4 && (ti < n || ri < rock.count); k++) {
      const x = (rnd() - 0.5) * W, z = (rnd() - 0.5) * W;
      const y = this.heightAt(x, z);
      if (y < 1.8) continue;
      const r = Math.hypot(x, z) / HALF;
      if (this.P.real && !this.P.mirror) {
        const lat = 90 - (r / 0.98) * 180;
        if (r < 0.12 || r > 0.84 || lat > 66) continue; // no forests on the ice
        if (((lat > 14 && lat < 36) || (lat < -18 && lat > -32)) && fbm(x * 0.02 + 40, z * 0.02, 3) > 0.42) continue; // nor in the deserts
      }
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * TAU);
      if (y < 14 && ti < n) {
        const sz = 1.2 + rnd() * 1.6;
        tree.setMatrixAt(ti++, m4.compose(p.set(x, crystal ? y - 0.3 : y + sz, z), q, s.set(sz, sz, sz)));
      } else if (ri < rock.count) {
        const sz = 1 + rnd() * 2.5;
        rock.setMatrixAt(ri++, m4.compose(p.set(x, y + sz * 0.4, z), q, s.set(sz, sz * 0.7, sz)));
      }
    }
    tree.count = ti;
    rock.count = ri;
    sc.add(tree, rock);
  }

  // named regions, settlements and mission sites
  places() {
    const sc = this.scene;
    const lit = new THREE.MeshBasicMaterial({ color: glow(0xffd27a, 2.2) });
    const houseGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
    const houses = new THREE.InstancedMesh(houseGeo, new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.8 }), 400);
    const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 6, 4), lit, 400);
    let hi = 0;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const posOf = (a, b) => (this.P.real ? this.gp(a, b) : [a * HALF * 0.8, b * HALF * 0.8]);
    for (const [name, a, b] of this.P.regions) {
      const [x, z] = posOf(a, b);
      // a little town of lit houses round each named place (none in open water)
      if (this.heightAt(x, z) > 0.4) {
        for (let i = 0; i < 26 && hi < 400; i++) {
          const ang = i * 2.399, rr = 3 + Math.sqrt(i) * 4;
          const hx = x + Math.cos(ang) * rr, hz = z + Math.sin(ang) * rr, hy = this.heightAt(hx, hz);
          if (hy < 0.5) continue;
          const sz = 0.8 + (i % 3) * 0.35;
          houses.setMatrixAt(hi, m4.compose(p.set(hx, hy + sz * 0.7, hz), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), s.set(sz, sz * (1 + (i % 4) * 0.4), sz)));
          lights.setMatrixAt(hi, m4.compose(p.set(hx, hy + sz * 1.8, hz), q, s.setScalar(1)));
          hi++;
        }
      }
      const hid = this.O && !this.known;
      this.regionPts = this.regionPts || [];
      this.regionPts.push({ name, x, z });
      this.label(hid ? 'Unknown place' : name, x, z, hid ? 'region unknown' : 'region', undefined, { name, x, z, hid });
    }
    houses.count = lights.count = hi;
    sc.add(houses, lights);

    // landmarks
    if (this.id === 'earth') {
      const [gx, gz] = geo(30, 31);
      const gold = new THREE.MeshStandardMaterial({ color: 0xe0b85c, roughness: 0.5, metalness: 0.3, flatShading: true });
      for (let i = 0; i < 3; i++) {
        const pyr = new THREE.Mesh(new THREE.ConeGeometry(4 - i, 5 - i, 4), gold);
        pyr.position.set(gx + i * 5 - 5, this.heightAt(gx, gz) + 2.4 - i * 0.5, gz + i * 2);
        pyr.rotation.y = Math.PI / 4;
        sc.add(pyr);
      }
      // the Antarctic gate: a ring standing in the ice wall
      const [ax, az] = geo(-72, -10);
      const gate = new THREE.Mesh(new THREE.TorusGeometry(7, 0.9, 10, 40), new THREE.MeshStandardMaterial({ color: 0x8aa0b8, roughness: 0.4 }));
      gate.position.set(ax, this.heightAt(ax, az) + 8, az);
      gate.lookAt(0, gate.position.y, 0);
      sc.add(gate);
      const swirl = this.deps.swirlMaterial(0x3388ff, 0xdff2ff);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(6.2, 40), swirl);
      disc.position.copy(gate.position);
      disc.rotation.copy(gate.rotation);
      sc.add(disc);
      this.swirl = swirl;
      // sunken Atlantis: glowing ruins round a lagoon
      const [tx, tz] = geo(31, -38);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 5, 8), new THREE.MeshStandardMaterial({ color: 0xbfe8f0, emissive: 0x1a5a6a }));
        col.position.set(tx + Math.cos(a) * 6, 1.8, tz + Math.sin(a) * 6);
        sc.add(col);
      }
    }
    if (this.id === 'sol') {
      // the eclipse at the heart: a black disc ringed with fire, hanging over the centre
      // its face is black obsidian, but veins of light pulse under it with every heartbeat
      this.coreMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uBeat: { value: 0 } },
        vertexShader: 'varying vec3 vL; varying vec3 vN; varying vec3 vV; void main(){ vL = normalize(position); vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
        fragmentShader: `uniform float uTime; uniform float uBeat; varying vec3 vL; varying vec3 vN; varying vec3 vV; ${this.deps.NOISE_GLSL}
          void main(){
            float n = fb(vL * 3.0 + vec3(0.0, uTime * 0.05, 0.0));
            float vein = 1.0 - smoothstep(0.0, 0.035, abs(n - 0.5));
            float vein2 = 1.0 - smoothstep(0.0, 0.025, abs(fb(vL * 7.0 - uTime * 0.03) - 0.5));
            float rim = pow(clamp(1.0 - dot(normalize(vN), normalize(vV)), 0.0, 1.0), 3.0);
            vec3 c = vec3(0.01, 0.005, 0.01) + vec3(1.0, 0.55, 0.2) * (vein * 0.9 + vein2 * 0.5) * (0.25 + uBeat * 1.6) + vec3(1.0, 0.7, 0.35) * rim * (0.5 + uBeat);
            gl_FragColor = vec4(c, 1.0);
          }`,
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(24, 48, 32), this.coreMat);
      core.position.set(0, 70, 0);
      sc.add(core);
      this.solCore = core;
      // sparks of light spiralling in, as if something inside is breathing them in
      const N = 700, sd = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) sd.set([Math.random(), Math.random() * TAU, (Math.random() - 0.5) * 2], i * 3);
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      sg.setAttribute('aSeed', new THREE.BufferAttribute(sd, 3));
      sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 70, 0), 200);
      this.sparkMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
        vertexShader: `uniform float uTime; attribute vec3 aSeed; varying float vA;
          void main(){
            float k = fract(aSeed.x + uTime * 0.08);
            float r = mix(140.0, 26.0, k * k);
            float a = aSeed.y + k * 7.0;
            vec3 p = vec3(cos(a) * r, 70.0 + aSeed.z * 50.0 * (1.0 - k), sin(a) * r);
            vA = smoothstep(0.0, 0.15, k) * (1.0 - smoothstep(0.92, 1.0, k));
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = 3.0 * (300.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.78, 0.4) * smoothstep(0.5, 0.0, d) * vA, 1.0); }',
      });
      sc.add(new THREE.Points(sg, this.sparkMat));
      this.label('✦ The Heart of Sol · tap to go inside', 0, 0, 'heart', 70 + 34, { heart: true });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(26, 2.4, 10, 80), new THREE.MeshBasicMaterial({ color: glow(0xffb070, 2.6) }));
      ring.position.copy(core.position);
      ring.rotation.x = Math.PI / 2.4;
      sc.add(ring);
      this.solRing = ring;
    }

    if (this.O) this.themeLandmarks(this.O.T);

    // mission sites: each world's relic on its dais (see relic.js), joined by roads
    const w = this.w;
    const siteXZ = (mid) => {
      if (this.P.sites && this.P.sites[mid]) return geo(...this.P.sites[mid]);
      // in the region the stage belongs to, a little off its name
      const SR = this.P.stageRegions || {};
      const R = this.P.regions.find((g) => g[0] === SR[mid]) || this.P.regions[0];
      return posOf(R[1] + 0.07, R[2] + 0.07);
    };
    // a sealed world's relics are already there, asleep: something waits at each of its stages
    this.sleepers = [];
    if (w.missions && !w.open && !this.O) {
      for (const mid of w.missions) {
        const [x, z] = siteXZ(mid);
        const r = makeRelic(this.relicTheme(), x, z, (a, b) => this.heightAt(a, b));
        r.mid = mid;
        this.scene.add(r.group);
        this.sleepers.push(r);
      }
    }
    // a world with no stages of its own still keeps its sacred places: a relic by each of its
    // first three named places, softly awake
    this.shrines = [];
    if (!(w.missions && w.missions.length) && !this.O) {
      for (const [name, a, b] of this.P.regions.slice(0, 3)) {
        const [x, z] = posOf(a + 0.07, b + 0.07);
        if (this.heightAt(x, z) < 0.5) continue;
        const r = makeRelic(this.relicTheme(), x, z, (u, v) => this.heightAt(u, v));
        const [px, pz] = posOf(a, b);
        r.place = { name, x: px, z: pz };
        this.scene.add(r.group);
        this.shrines.push(r);
      }
    }
    if (w.missions && w.open) {
      for (const mid of w.missions) {
        const [x, z] = siteXZ(mid);
        const pin = this.makePin(mid, x, z);
        this.label(MISSIONS[mid].name, x, z, 'site', pin.p.y + 27, { mid });
      }
      // ley lines of the grid: each stage joined to the one that opens it; a pulse of light runs
      // along a line once its first stage is cleared (gold once both ends are)
      this.leyLines = [];
      for (const p of this.pins) {
        const M = MISSIONS[p.mid], from = M.requires && this.pins.find((q) => q.mid === M.requires);
        if (!from) continue;
        const geo = this.routeGeometry(from.p, p.p);
        const mat = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: { uTime: { value: 0 }, uLit: { value: 0 }, uDone: { value: 0 }, uLen: { value: geo.userData.len }, uC: { value: new THREE.Color(0x6fe7ff) } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: ROUTE_FRAG,
        });
        const road = new THREE.Mesh(geo, mat);
        road.renderOrder = 2;
        sc.add(road);
        // sparks of light travel a road once it is open
        const sparks = makeLightPath(new THREE.CatmullRomCurve3(geo.userData.mid), { core: false, halo: 0, comets: 3, spark: 4.5, speed: 28, anchors: false, color: 0x9ff6ff });
        sparks.group.renderOrder = 3;
        sc.add(sparks.group);
        this.leyLines.push({ mat, from: M.requires, to: p.mid, sparks });
      }
    }
  }

  // The beams of a world's relics rise and meet in one star of light high over it: every sacred
  // place of the world joined to the others (and not threads rising to nothing). Energy climbs
  // each beam to the star; the star burns as bright as its relics are awake. Built again when a
  // hidden stage is found.
  linkRelics() {
    if (this.link) {
      this.scene.remove(this.link.g);
      this.link.g.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      this.link = null;
    }
    // every relic of the world, with what it is (a stage, a sealed world's stage, a sacred place)
    const num = (mid) => MISSIONS[mid].num ?? '✦';
    const entries = [
      ...this.pins.map((p) => ({ kind: 'stage', mid: p.mid, r: p.relic, name: MISSIONS[p.mid].name, icon: num(p.mid) })),
      ...(this.sleepers || []).map((r) => ({ kind: 'sleep', mid: r.mid, r, name: MISSIONS[r.mid].name, icon: num(r.mid) })),
      ...(this.shrines || []).map((r) => ({ kind: 'place', r, place: r.place, name: r.place.name, icon: '✧' })),
    ];
    for (const e of entries) e.c = new THREE.Vector3(e.r.group.position.x, e.r.top + 12, e.r.group.position.z);
    const relics = entries.map((e) => e.r);
    if (!relics.length) return;
    const star = new THREE.Vector3();
    for (const r of relics) star.add(r.group.position);
    star.divideScalar(relics.length).setY(175);
    const g = new THREE.Group(), uTime = { value: 0 }, up = new THREE.Vector3(0, 1, 0);
    const beams = relics.map((r) => {
      r.beam.visible = false;
      const a = r.group.position.clone().setY(r.top + 12), len = a.distanceTo(star);
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
        uniforms: { uTime, uOn: { value: 0 }, uC: { value: new THREE.Color() } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        // (pulses of light climb from the relic to the star)
        fragmentShader: `uniform float uTime; uniform float uOn; uniform vec3 uC; varying vec2 vUv;
          void main(){
            float a = (0.06 + 0.26 * uOn) * (0.55 + 0.45 * (1.0 - vUv.y));
            float pulse = smoothstep(0.9, 1.0, sin(vUv.y * 16.0 - uTime * 2.0)) * (0.25 + 0.75 * uOn);
            gl_FragColor = vec4(uC * (1.0 + pulse), a + pulse * 0.25);
          }`,
      });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.75, len, 8, 1, true).translate(0, len / 2, 0), mat);
      m.position.copy(a);
      m.quaternion.setFromUnitVectors(up, star.clone().sub(a).normalize());
      m.renderOrder = 3;
      g.add(m);
      return { r, mat };
    });
    // the star: a turning crystal of light in two rings, in a soft glow
    const col = new THREE.Color(this.relicTheme().aura);
    const s = new THREE.Group();
    s.position.copy(star);
    const coreMat = new THREE.MeshBasicMaterial({ color: col.clone(), fog: false });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0).scale(1, 1.5, 1), coreMat);
    const ringMat = new THREE.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.2, 6, 96), ringMat), r2 = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.14, 6, 96), ringMat);
    r1.rotation.x = Math.PI / 2 + 0.35;
    r2.rotation.x = Math.PI / 2 - 0.5;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: col.clone(), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(44);
    // it shines: two wheels of rays turning against each other, whether its relics wake or sleep
    const rayMat = (o) => new THREE.SpriteMaterial({ map: starRays(), color: col.clone(), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const rays = [new THREE.Sprite(rayMat(0.7)), new THREE.Sprite(rayMat(0.5))];
    rays[0].scale.setScalar(78);
    rays[1].scale.setScalar(52);
    rays[1].material.rotation = Math.PI / 12;
    // and a soft shaft of its light falls to the land below it
    const shaftH = star.y - 4;
    const shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uTime, uA: { value: 0.1 }, uC: { value: col.clone() } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // (bright in the middle of the shaft, fading at its edges and toward the ground; light drifts down it)
      fragmentShader: `uniform float uTime; uniform float uA; uniform vec3 uC; varying vec2 vUv; varying vec3 vN;
        void main(){
          float edge = pow(abs(vN.z), 1.6);
          float fall = 0.2 + 0.8 * vUv.y * vUv.y;
          float drift = 0.85 + 0.15 * sin(vUv.y * 18.0 + uTime * 1.6);
          gl_FragColor = vec4(uC, uA * edge * fall * drift);
        }`,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3, 30, shaftH, 40, 1, true), shaftMat);
    shaft.position.y = -shaftH / 2;
    shaft.renderOrder = 2;
    s.add(shaft, core, r1, r2, halo, ...rays);
    g.add(s);
    this.scene.add(g);
    this.link = { g, beams, uTime, core, coreMat, ringMat, halo, rays, shaftMat, rings: [r1, r2], col, pos: star, entries };
  }

  // every stage of this world won (its star then turns gold and has a gift)
  worldWon() {
    const ms = this.w.missions, S = this.app.save.stars;
    return !!(ms && ms.length && ms.every((m) => (S[m] || 0) > 0));
  }
  starKey() {
    return 'star:' + String(this.id).replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 8);
  }
  relicState(e) {
    if (e.kind !== 'stage') return 'asleep';
    const S = this.app.save.stars, M = MISSIONS[e.mid];
    if ((S[e.mid] || 0) > 0) return 'won';
    return !M.requires || (S[M.requires] || 0) > 0 ? 'awake' : 'waiting';
  }

  // Tap the star: the view rises until the star hangs in the middle of it, over the whole world,
  // and its card lists the world's relics, how many are won, and its gift
  openStar() {
    const L = this.link;
    if (!L || this.launching || this.heartDive || this.inside || this.starDive) return;
    // (on an upright phone the card covers the lower part of the screen: the star hangs higher)
    const back = (L.pos.y / Math.tan(clamp(this.tilt, 0.35, 1.5))) * (this.vh > this.vw ? 0.45 : 1);
    this.focusTarget.set(L.pos.x - Math.sin(this.yaw) * back, 0, L.pos.z - Math.cos(this.yaw) * back);
    this.hTarget = 440;
    this.glide.set(0, 0);
    this.showStarCard();
    this.app.sfx.play('rare');
  }
  showStarCard() {
    const L = this.link, S = this.app.save;
    // (the world's own stages count toward its star; a found secret stage is listed too)
    const main = (e) => (this.w.missions || []).includes(e.mid);
    const stages = L.entries.filter((e) => (e.kind === 'stage' || e.kind === 'sleep') && main(e));
    const rows = L.entries.map((e) => ({ name: e.name, icon: e.icon, state: this.relicState(e), sub: e.kind === 'place' ? 'a sacred place' : e.kind === 'sleep' ? 'its world is sealed' : main(e) ? '' : 'a secret stage' }));
    this.app.ui.openStar({
      world: this.w, rows,
      won: stages.filter((e) => this.relicState(e) === 'won').length, total: stages.length,
      complete: this.worldWon(), claimed: S.rubyClaims.includes(this.starKey()),
      gift: { rubies: RUBY.worldStar, blue: RUBY.worldStarBlue },
      onPick: (i) => this.relicTap(L.entries[i]),
      onClaim: () => this.claimStar(),
      inside: this.starInfo(),
      onEnter: () => this.enterStar(),
    });
  }

  // ---------------------------------------------------------------- inside the star
  // what the star holds: its three trials and their state, the road chosen in it (null: a star
  // whose trials have not come yet)
  starInfo() {
    const ST = STAR[this.id];
    if (!ST) return null;
    const S = this.app.save, open = worldStagesWon(this.id, S.stars);
    return {
      open: open || stageOpen(MISSIONS[ST.missions[0]], S.stars),
      road: (S.align && S.align[this.id] && S.align[this.id].a) || null,
      trials: ST.missions.map((mid) => {
        const M = MISSIONS[mid], won = (S.stars[mid] || 0) > 0;
        return { mid, name: M.name, goal: M.goal, brief: M.brief, stars: S.stars[mid] || 0, state: won ? 'won' : stageOpen(M, S.stars) ? 'open' : 'locked' };
      }),
    };
  }

  // into the star: the view flies at it, a warp, and we are inside (instant: straight in, as when a
  // trial ends)
  enterStar(instant = false) {
    const L = this.link, info = this.starInfo();
    if (!L || !info || !info.open || this.inside || this.starDive || this.launching || this.heartDive) return;
    this.app.ui.hide('owSheet');
    if (instant) return this.showInside();
    this.starDive = { t: 0, from: this.camera.position.clone() };
    this.app.sfx.play('portal');
  }

  showInside() {
    const L = this.link, ST = STAR[this.id];
    this.starDive = null;
    this.inside = buildStarInside(L.pos, ST.col);
    this.scene.add(this.inside.g);
    this.inside.g.updateMatrixWorld(true); // (the trials' places, for their names, before the first frame)
    L.g.visible = false;
    this.insideSel = this.insideSel ?? 0;
    const info = this.starInfo();
    // (the first trial not yet won is the one chosen)
    const firstOpen = info.trials.findIndex((t) => t.state === 'open');
    this.insideSel = firstOpen >= 0 ? firstOpen : 0;
    this.insideLabels = info.trials.map((T, i) => {
      const p = this.inside.spot(i);
      const el = this.label(T.name, p.x, p.z, 'trial', p.y + 6, { trial: i });
      return el;
    });
    this.app.ui.hideWorldTitle && this.app.ui.hideWorldTitle();
    this.insideCard();
    // inside a Star is the astral sea: the first time, you rise into it
    this.app.ui.rise(4);
  }

  insideCard() {
    const info = this.starInfo();
    this.app.ui.openStarInside({
      world: this.w, star: STAR[this.id], info, sel: this.insideSel,
      onPick: (i) => {
        this.insideSel = i;
        this.insideCard();
      },
      onPlay: (mid) => this.app.startMission(mid),
      onLeave: () => this.leaveStar(),
    });
  }

  leaveStar() {
    if (!this.inside) return;
    const L = this.link;
    this.scene.remove(this.inside.g);
    this.inside.g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    this.inside = null;
    for (const el of this.insideLabels || []) el.remove();
    this.labels = this.labels.filter((x) => x.kind !== 'trial');
    this.insideLabels = null;
    if (L) L.g.visible = true;
    this.app.ui.warp();
    this.app.ui.hide('owSheet');
    this.showStarCard();
  }
  // the star's gift: once a world, when every stage of it is won
  claimStar() {
    const S = this.app.save, key = this.starKey();
    if (!this.worldWon() || S.rubyClaims.includes(key)) return;
    S.rubyClaims.push(key);
    S.rubies += RUBY.worldStar;
    S.blue = (S.blue || 0) + RUBY.worldStarBlue;
    this.app.saveNow();
    this.app.ui.banner('STAR OF ' + this.w.name.toUpperCase(), `+${RUBY.worldStar} ♦ · +${RUBY.worldStarBlue} blue ruby`, 2.8);
    this.app.sfx.play('rare');
    this.app.ui.rubyCount();
    this.showStarCard();
  }
  // Tap a relic (or pick it on the star's card): a stage's relic opens its stage; a sacred place's
  // relic (or a sealed world's) opens the card of the place it stands by
  relicTap(e) {
    if (this.launching || this.heartDive) return;
    if (e.kind === 'stage') {
      this.app.selMission = e.mid;
      this.focusTarget.set(e.c.x, 0, e.c.z);
      this.hTarget = 140;
      this.app.ui.openWorld(this.id);
      this.app.sfx.play('rare');
      return;
    }
    let place = e.place;
    if (!place) {
      const SR = this.P.stageRegions || {}, R = (this.regionPts || []).find((q) => q.name === SR[e.mid]);
      place = R || { name: e.name, x: e.c.x, z: e.c.z };
    }
    const note = e.kind === 'sleep'
      ? `${e.name}: its relic stands here asleep. It wakes when ${this.w.name} opens.`
      : `Its relic wakes when ${this.w.name}'s chapter opens.`;
    this.openPlace({ ...place, x: e.c.x, z: e.c.z }, note);
  }

  updateLink(t) {
    const L = this.link;
    if (!L) return;
    L.uTime.value = t;
    let sum = 0;
    for (const b of L.beams) {
      b.mat.uniforms.uOn.value = b.r.level;
      b.mat.uniforms.uC.value.copy(b.r.aura);
      sum += b.r.level;
    }
    const on = sum / L.beams.length, beat = 0.85 + 0.15 * Math.sin(t * 2.2);
    // (every stage of the world won: the star turns gold; its last trial won, it burns with the road
    // chosen inside it: white, or crimson)
    const road = this.app.save.align && this.app.save.align[this.id] && this.app.save.align[this.id].a;
    const col = road === 'light' ? _starWhite : road === 'shadow' ? _starCrimson : this.worldWon() ? _starGold : L.col;
    // (it always shines; the more of its relics are awake, the brighter)
    L.coreMat.color.copy(col).multiplyScalar(1.6 + 1.8 * on * beat);
    L.ringMat.color.copy(col);
    L.halo.material.color.copy(col);
    L.ringMat.opacity = (0.45 + 0.4 * on) * beat;
    L.halo.material.opacity = (0.45 + 0.3 * on) * beat;
    const twinkle = 0.82 + 0.18 * Math.sin(t * 3.1) * Math.sin(t * 1.7 + 1);
    for (let i = 0; i < L.rays.length; i++) {
      const R = L.rays[i].material;
      R.color.copy(col);
      R.opacity = (i ? 0.4 + 0.25 * on : 0.55 + 0.3 * on) * twinkle;
      R.rotation = i ? Math.PI / 12 - t * 0.07 : t * 0.04;
    }
    L.shaftMat.uniforms.uC.value.copy(col);
    L.shaftMat.uniforms.uA.value = (0.08 + 0.08 * on) * beat;
    L.core.rotation.y = t * 0.6;
    L.rings[0].rotation.z = t * 0.4;
    L.rings[1].rotation.z = -t * 0.3;
  }

  // this world's relic (Earth, Mars and the Moon have their own; any other world a crystal in its
  // own colour)
  relicTheme() {
    // (a world's land colour is its brighter one: its aura)
    const col = this.w.land ?? this.w.color ?? (this.O ? this.O.T.pal[4] : this.id === 'sol' ? SOL_PAL[4] : this.pal()[4]);
    return relicTheme(this.O ? 'outer' : this.id, col);
  }

  // a stage's marker: the world's relic on its dais (col: a hidden stage's own colour)
  makePin(mid, x, z, col) {
    const relic = makeRelic(this.relicTheme(), x, z, (a, b) => this.heightAt(a, b));
    this.scene.add(relic.group);
    const pin = { mid, p: new THREE.Vector3(x, relic.top, z), g: relic.group, relic, accent: col, ph: Math.random() };
    this.pins.push(pin);
    return pin;
  }

  // the highest the drawn land stands in the square of its grid round (x, z)
  landTop(x, z) {
    const step = W / this.segs, i = Math.floor((x + HALF) / step), j = Math.floor((z + HALF) / step);
    let top = -2;
    for (let a = 0; a <= 1; a++) for (let b = 0; b <= 1; b++) top = Math.max(top, this.heightAt(-HALF + (i + a) * step, -HALF + (j + b) * step));
    return top;
  }

  // a road between two stages, lying on the land (and on the sea): it bends a little, like a real
  // road, and rises over every hill it crosses
  routeGeometry(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len, bend = len * 0.1 * ((a.x * b.z - a.z * b.x) >= 0 ? 1 : -1);
    const N = Math.max(30, Math.ceil(len / 2.5)), HW = 1.5;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, sb = 4 * t * (1 - t);
      pts.push([a.x + dx * t + nx * bend * sb, a.z + dz * t + nz * bend * sb]);
    }
    const pos = [], uv = [], idx = [], mid = [];
    let along = 0;
    for (let i = 0; i <= N; i++) {
      const [x, z] = pts[i], [x0, z0] = pts[Math.max(0, i - 1)], [x1, z1] = pts[Math.min(N, i + 1)];
      const tl = Math.hypot(x1 - x0, z1 - z0) || 1, ox = -(z1 - z0) / tl * HW, oz = (x1 - x0) / tl * HW;
      if (i) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      // (over the land as it is drawn: between its points the land can stand higher than the
      // height worked out at the road's own point, and the road sank into the hills)
      const y = Math.max(0, this.landTop(x, z), this.landTop(x + ox, z + oz), this.landTop(x - ox, z - oz)) + 1.1;
      pos.push(x + ox, y, z + oz, x - ox, y, z - oz);
      mid.push(new THREE.Vector3(x, y + 0.6, z));
      uv.push(along, 0, along, 1);
      if (i) {
        const k = (i - 1) * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.userData.len = along;
    geo.userData.mid = mid;
    return geo;
  }

  // each dome builds on a grand scale: forges, crystal temples, gold spires, giant trees, arks
  themeLandmarks(T) {
    const sc = this.scene, kind = T.landmark;
    const solidN = { forge: 46, temple: 34, towers: 150, trees: 70, arks: 14 }[kind];
    let seed = 777;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const shapes = {
      forge: [new THREE.CylinderGeometry(0.5, 1.1, 1, 6), 0x2a1a18, new THREE.OctahedronGeometry(0.9, 0), glow(0xff7a2a, 2.6)],
      temple: [new THREE.CylinderGeometry(0.4, 0.5, 1, 6), 0xd9c8ff, crystalCluster(9, 6, 2.6), glow(0xb08aff, 2.2)],
      towers: [new THREE.CylinderGeometry(0.25, 0.6, 1, 6), 0xe8c870, new THREE.SphereGeometry(0.5, 8, 6), glow(0xfff2c0, 3)],
      trees: [new THREE.CylinderGeometry(0.5, 0.9, 1, 7), 0x5a3a24, new THREE.IcosahedronGeometry(1, 1), new THREE.Color(0x3f9a3a)],
      arks: [new THREE.BoxGeometry(4, 1, 1.4), 0xe0e8f0, new THREE.SphereGeometry(0.6, 8, 6), glow(0x8ff0ff, 3)],
    }[kind];
    const solid = new THREE.InstancedMesh(shapes[0], new THREE.MeshStandardMaterial({ color: shapes[1], roughness: 0.6, flatShading: true }), solidN);
    const top = new THREE.InstancedMesh(shapes[2], kind === 'trees' ? new THREE.MeshStandardMaterial({ color: shapes[3], roughness: 0.8, flatShading: true }) : kind === 'temple' ? crystalMaterial(0xb08aff, 1.2) : new THREE.MeshBasicMaterial({ color: shapes[3] }), solidN);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const regionAt = this.P.regions.map(([, a, b]) => [a * HALF * 0.8, b * HALF * 0.8]);
    let n = 0;
    for (let k = 0; k < solidN * 30 && n < solidN; k++) {
      // gold spires crowd round the named places (cities); the rest spread over the land
      let x, z;
      if (kind === 'towers' && rnd() < 0.8) {
        const [cx, cz] = regionAt[Math.floor(rnd() * regionAt.length)];
        const a = rnd() * TAU, rr = Math.sqrt(rnd()) * 40;
        x = cx + Math.cos(a) * rr;
        z = cz + Math.sin(a) * rr;
      } else {
        x = (rnd() - 0.5) * W * 0.9;
        z = (rnd() - 0.5) * W * 0.9;
      }
      const y = this.heightAt(x, z);
      if (kind === 'arks' ? y > -1 : y < 1.5) continue; // arks float on the sea; the rest stand on land
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * TAU);
      if (kind === 'arks') {
        const sz = 2.5 + rnd() * 2;
        solid.setMatrixAt(n, m4.compose(p.set(x, 0.6 * sz, z), q, s.set(sz, sz, sz)));
        top.setMatrixAt(n, m4.compose(p.set(x, 2.4 * sz, z), q, s.setScalar(sz * 0.6)));
      } else {
        const h = { forge: 14, temple: 10, towers: 18, trees: 22 }[kind] * (0.6 + rnd() * 0.9);
        const w = { forge: 1.6, temple: 1.2, towers: 1.2, trees: 1.4 }[kind] * (0.8 + rnd() * 0.5);
        solid.setMatrixAt(n, m4.compose(p.set(x, y + h / 2, z), q, s.set(w, h, w)));
        const ts = kind === 'trees' ? h * 0.42 : kind === 'temple' ? 2 + rnd() : 1.4;
        top.setMatrixAt(n, m4.compose(p.set(x, y + h + (kind === 'trees' ? ts * 0.5 : kind === 'temple' ? 0 : 0.8), z), q, s.set(ts, kind === 'temple' ? ts : ts * (kind === 'trees' ? 0.8 : 1), ts)));
      }
      n++;
    }
    solid.count = top.count = n;
    sc.add(solid, top);
    // the Golden Hive's Light Engine and the Crimson Reach's lava glow: a beam of light over the first place
    if (kind === 'towers' || kind === 'forge') {
      const [bx, bz] = regionAt[kind === 'towers' ? 1 : 2];
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 8, 240, 20, 1, true), new THREE.MeshBasicMaterial({ color: glow(kind === 'towers' ? 0xffe08a : 0xff5a1a, 1.2), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.position.set(bx, 120, bz);
      sc.add(beam);
    }
  }

  label(text, x, z, kind, y, info) {
    const el = document.createElement('div');
    el.className = 'wlabel inner ' + kind;
    el.innerHTML = `<b></b>`;
    el.querySelector('b').textContent = text;
    if (info) {
      // a tap on the label opens what is there
      el.classList.add('tappable');
      el.onpointerdown = (ev) => ev.stopPropagation();
      el.onclick = (ev) => {
        ev.stopPropagation();
        if (info.heart) this.diveHeart();
        else if (info.trial !== undefined) {
          this.insideSel = info.trial;
          this.insideCard();
        } else if (info.signal) this.tapSignal();
        else if (info.hiddenSite) this.openHidden(info.hiddenSite);
        else if (info.mid) {
          this.app.selMission = info.mid;
          this.app.ui.openWorld(this.id);
        } else this.openPlace(info);
      };
    }
    el.style.display = 'none';
    this.ow.labels.appendChild(el);
    this.labels.push({ el, kind, info, p: new THREE.Vector3(x, y ?? Math.max(2, this.heightAt(x, z)) + 6, z) });
    return el;
  }

  // ---------------------------------------------------------------- entering, leaving, 2D
  enter() {
    this.active = true;
    // start high over the whole world and settle a little lower (on Earth, over the first mission)
    const first = this.pins[0];
    this.focusTarget.set(first ? first.p.x * 0.6 : 0, 0, first ? first.p.z * 0.6 : 0);
    this.focus.set(0, 0, 0);
    this.h = H_MAX;
    this.hTarget = 330;
    this.app.ui.worldTitle({ ...this.w, tag: (this.w.tag || this.w.name) + (this.scan ? ' · long-range scan' : ' · inside'), lore: this.w.lore, small: true, layer: String(this.id).startsWith('outer:') ? 5 : undefined });
    this.app.ui.scanFx(!!this.scan, this.w.name);
    // Q / E turn the view, R / F tilt it; the right mouse button drags to turn and tilt
    const KEYS = { q: ['y', -1], e: ['y', 1], r: ['p', 1], f: ['p', -1] };
    this.onKey = (ev) => {
      const k = KEYS[ev.key.toLowerCase()];
      if (!k || ev.target.tagName === 'INPUT') return;
      this.spin[k[0]] = ev.type === 'keydown' ? k[1] : 0;
      this.goal = null;
    };
    this.onCtx = (ev) => ev.preventDefault();
    addEventListener('keydown', this.onKey);
    addEventListener('keyup', this.onKey);
    this.app.canvas.addEventListener('contextmenu', this.onCtx);
  }

  // ---------------------------------------------------------------- explored land
  // On the open home worlds the land flown low over is kept as explored (32×32 cells, saved), and
  // each open stage counts the land round itself. Nothing is drawn for it: it finds the hidden
  // places, and the grid counts it.
  buildFog() {
    if (this.O || !this.w.open || !homeWorld(this.id)) return;
    const S = this.app.save, N = 32;
    const bits = new Uint8Array(N * N);
    const hex = S.explored[this.id];
    if (hex) for (let i = 0; i < 256; i++) {
      const v = parseInt(hex[i], 16);
      for (let b = 0; b < 4; b++) bits[i * 4 + b] = (v >> b) & 1;
    }
    this.fog = { N, bits, saveT: 0 };
    for (const p of this.pins) {
      const M = MISSIONS[p.mid];
      if (!M.requires || (S.stars[M.requires] || 0) > 0) this.reveal(p.p.x, p.p.z, 75);
    }
    this.buildHidden();
    this.grid = gridStats(this.id, S);
  }

  // ---------------------------------------------------------------- hidden places
  buildHidden() {
    this.hidden = [];
    for (const H of HIDDEN[this.id] || []) {
      const [x0, z0] = H.ll ? this.gp(...H.ll) : [H.at[0] * HALF * 0.8, H.at[1] * HALF * 0.8];
      // on land, as near as can be to where it was meant to be
      let x = x0, z = z0;
      for (let k = 1; k < 90 && this.heightAt(x, z) < 1.2; k++) {
        const a = k * 2.399, r = k * 2.5;
        x = x0 + Math.cos(a) * r;
        z = z0 + Math.sin(a) * r;
      }
      const key = this.id + ':' + H.id;
      const site = { H, key, x, z, found: this.app.save.found.includes(key) };
      this.hidden.push(site);
      if (site.found) this.showHidden(site, false);
    }
  }

  // the place shows itself: a stage becomes a pin in its own colour; a sanctum, rings of light
  showHidden(site, fresh) {
    const H = site.H, sc = this.scene, y = Math.max(0, this.heightAt(site.x, site.z));
    const M = MISSIONS[H.id];
    site.col = { rescue: 0xffa040, lair: 0xff4a5a, sanctum: new THREE.Color(H.color || '#b08aff').getHex(), well: 0xdfe8ff, panic: 0xb03050 }[H.kind];
    if (M) {
      const pin = this.makePin(H.id, site.x, site.z, site.col);
      pin.col = site.col;
      this.label('✦ ' + M.name, site.x, site.z, 'site secret', pin.p.y + 27, { mid: H.id });
      if (fresh) this.linkRelics(); // its beam joins the world's star
    } else {
      const g = new THREE.Group();
      g.position.set(site.x, y, site.z);
      const mat = new THREE.MeshBasicMaterial({ color: glow(site.col, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const base = new THREE.Mesh(new THREE.TorusGeometry(8, 0.45, 8, 64), mat);
      base.rotation.x = Math.PI / 2;
      base.position.y = 2;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.35, 8, 48), mat);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.35, 8, 48), mat);
      r1.position.y = r2.position.y = 12;
      r2.rotation.y = Math.PI / 2;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), mat);
      core.position.y = 12;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.5, 30, 10, 1, true), new THREE.MeshBasicMaterial({ color: glow(site.col, 1.2), transparent: true, opacity: 0.5, alphaMap: threadFade(), blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.position.y = 15;
      g.add(base, r1, r2, core, beam);
      sc.add(g);
      site.marker = g;
      site.mat = mat;
      site.spin = [r1, r2, core];
      this.label('✧ ' + H.name, site.x, site.z, 'site secret', y + 40, { hiddenSite: H.id });
    }
    if (fresh) {
      this.app.save.found.push(site.key);
      this.app.saveNow();
      this.app.ui.banner('DISCOVERED', H.name, 2.6);
      this.app.sfx.play('rare');
      this.reveal(site.x, site.z, 60);
    }
  }

  // is the Moon shining on (x, z)? (only the worlds with a sky have one)
  moonOver(x, z) {
    return !!(this.dn && this._mp) && Math.hypot(this._mp.x - x, this._mp.y - z) < 150;
  }

  // seconds until the Moon shines on (x, z) again (0: not within the next seven minutes)
  moonWait(x, z) {
    if (!this.dn) return 0;
    const now = performance.now() / 1000, K = {}, v = new THREE.Vector2();
    for (let k = 1; k < 420; k++) {
      earthSky(now + k, K);
      this.lemPos(K.s + Math.PI / 2, K.phi, v);
      if (Math.hypot(v.x - x, v.y - z) < 150) return k;
    }
    return 0;
  }

  openHidden(id) {
    const s = (this.hidden || []).find((q) => q.H.id === id);
    if (!s || !s.found || this.launching || this.heartDive) return;
    if (MISSIONS[id]) {
      this.app.selMission = id;
      this.app.ui.openWorld(this.id);
      return;
    }
    this.focusTarget.set(s.x, 0, s.z);
    this.hTarget = Math.min(this.hTarget, 180);
    const asleep = !!s.H.night && !this.moonOver(s.x, s.z);
    this.app.ui.openSanctum({ H: s.H, key: s.key, asleep, wait: asleep ? this.moonWait(s.x, s.z) : 0 });
    this.app.sfx.play('click');
  }

  reveal(x, z, r) {
    const F = this.fog;
    if (!F) return 0;
    const N = F.N, cs = W / N;
    let added = 0;
    const i0 = Math.max(0, Math.floor((x - r + HALF) / cs)), i1 = Math.min(N - 1, Math.floor((x + r + HALF) / cs));
    const j0 = Math.max(0, Math.floor((z - r + HALF) / cs)), j1 = Math.min(N - 1, Math.floor((z + r + HALF) / cs));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = -HALF + (i + 0.5) * cs, cz = -HALF + (j + 0.5) * cs;
      if (Math.hypot(cx - x, cz - z) > r + cs * 0.5 || F.bits[j * N + i]) continue;
      F.bits[j * N + i] = 1;
      added++;
    }
    if (added) F.unsaved = true;
    return added;
  }

  saveFog() {
    const F = this.fog;
    let hex = '';
    for (let i = 0; i < 256; i++) {
      let v = 0;
      for (let b = 0; b < 4; b++) v |= F.bits[i * 4 + b] << b;
      hex += v.toString(16);
    }
    this.app.save.explored[this.id] = hex;
    this.app.saveNow();
    F.unsaved = false;
  }

  // has this spot been explored? (true where there is no fog)
  seenAt(x, z) {
    const F = this.fog;
    if (!F) return true;
    const cs = W / F.N, i = Math.floor((x + HALF) / cs), j = Math.floor((z + HALF) / cs);
    return i < 0 || j < 0 || i >= F.N || j >= F.N ? true : !!F.bits[j * F.N + i];
  }

  // how much of the land has been explored (0..1)
  exploredShare() {
    const F = this.fog;
    if (!F) return 1;
    const cs = W / F.N;
    let land = 0, seen = 0;
    for (let j = 0; j < F.N; j++) for (let i = 0; i < F.N; i++) {
      const x = -HALF + (i + 0.5) * cs, z = -HALF + (j + 0.5) * cs;
      if (Math.hypot(x, z) > HALF * 0.97 || this.maskAt(x, z) < 0.4) continue;
      land++;
      if (F.bits[j * F.N + i]) seen++;
    }
    return land ? seen / land : 1;
  }

  updateFog(dt, t) {
    const F = this.fog;
    // flying low explores the land under you: the lower, the wider
    if (this.active && !this.launching && !this.heartDive && this.h < 300 && this.reveal(this.focus.x, this.focus.z, 40 + (300 - this.h) * 0.15) && !this.fogHint) {
      this.fogHint = true;
      if (this.hidden.some((s) => !s.found)) this.app.ui.toast('Fly low over the land: hidden places wait to be found.', 3.5);
    }
    const S = this.app.save;
    for (const s of this.hidden) {
      if (!s.found) {
        // found once you have flown low over it (the Moon Well also needs the Moon over it)
        if (this.seenAt(s.x, s.z) && (!s.H.night || this.moonOver(s.x, s.z))) {
          s.found = true;
          this.showHidden(s, true);
        }
        continue;
      }
      if (!s.marker) continue;
      const solved = S.solved.includes(s.key), awake = !s.H.night || this.moonOver(s.x, s.z);
      s.mat.color.copy(glow(solved ? 0xffd27a : s.col, awake ? 2.2 : 0.45));
      s.spin[0].rotation.y += dt * 0.9;
      s.spin[1].rotation.y += dt * 0.9;
      s.spin[2].rotation.y -= dt * 1.6;
    }
    // the grid: a region lights up once it is explored and everything in it is done
    F.gridT = (F.gridT || 0) - dt;
    if (F.gridT <= 0) {
      F.gridT = 1;
      const G = gridStats(this.id, S);
      if (this.grid && G) for (const name of G.lit) if (!this.grid.lit.has(name)) this.app.ui.toast(`✦ <b>${name}</b> is lit · the grid of ${this.w.name} is ${G.pct}% lit`, 3.5);
      this.grid = G;
    }
    // (saved now and then, and on leaving the map: a save every second and a half while flying
    // low wrote the whole save game each time)
    F.saveT -= dt;
    if (F.unsaved && F.saveT <= 0) {
      F.saveT = 8;
      this.saveFog();
    }
  }

  // a place on the map: glide over it and show its card
  openPlace(info, note) {
    if (this.launching || this.heartDive) return;
    this.focusTarget.set(info.x, 0, info.z);
    this.hTarget = Math.min(this.hTarget, 210);
    // the stages whose sites lie nearest this place
    const near = (p) => {
      let best = null, d = 1e9;
      for (const R of this.regionPts || []) {
        const dd = Math.hypot(R.x - p.x, R.z - p.z);
        if (dd < d) {
          d = dd;
          best = R.name;
        }
      }
      return best;
    };
    const SR = this.P.stageRegions || {};
    const stages = this.pins.filter((p) => (SR[p.mid] || near(p.p)) === info.name).map((p) => p.mid);
    const ruler = this.O ? (this.known ? this.O.T.ruler.name : 'Unknown') : (FACTIONS[this.w.ruler] || {}).name || 'Unknown';
    const status = this.scan ? 'Seen from afar' : this.O ? 'Landed' : this.w.open ? 'Open' : 'Sealed';
    this.app.ui.openPlace({ world: this.w, name: info.name, hid: info.hid, stages, ruler, status, note });
    this.app.sfx.play('click');
  }

  // ---------------------------------------------------------------- signals
  // Every world of the far domes hides one signal. From afar a scan shows only a faint ping,
  // roughly where it is. Landed, a beacon marks it: fly low over it to find what it is.
  buildSignal() {
    const O = this.O, S = this.app.save, id = `${O.di}:${O.wi}`;
    let seed = (this.seed % 100000) + 17;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let x = 0, z = 0;
    for (let k = 0; k < 400; k++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * HALF * 0.7;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      if (this.heightAt(x, z) > 2.5) break;
    }
    const [name, lore] = O.T.signals[O.wi];
    const found = S.signals.includes(id);
    const oa = rnd() * TAU, px = x + (this.scan ? Math.cos(oa) * 34 : 0), pz = z + (this.scan ? Math.sin(oa) * 34 : 0);
    const y = Math.max(0, this.heightAt(px, pz));
    const g = new THREE.Group();
    g.position.set(px, y, pz);
    this.scene.add(g);
    const col = found ? 0xffd27a : 0x6fe7ff;
    const ring = new THREE.Mesh(new THREE.RingGeometry(6, 7.2, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(col, 2), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ring.position.y = 0.8;
    g.add(ring);
    let beam = null;
    if (!this.scan) {
      beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: glow(col, 1.3), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.position.y = 45;
      g.add(beam);
    }
    const text = found ? '✓ ' + name : this.scan ? 'Faint signal' : '? Unknown signal';
    const el = this.label(text, px, pz, 'signal' + (found ? ' found' : ''), y + (this.scan ? 14 : 96), { signal: true });
    this.sig = { id, name, lore, found, x, z, g, ring, beam, el, hover: 0 };
  }

  updateSignal(dt) {
    const G = this.sig, k = (this.t * 0.6) % 1;
    G.ring.scale.setScalar(0.6 + k * (this.scan ? 2.2 : 1.4));
    G.ring.material.opacity = (1 - k) * (this.scan ? 0.6 : 0.9);
    if (G.beam) G.beam.material.opacity = 0.28 + Math.sin(this.t * 3) * 0.1;
    // flying low over it finds it
    if (!this.scan && !G.found && !this.launching) {
      const near = Math.hypot(this.focus.x - G.x, this.focus.z - G.z) < 34 && this.h < 200;
      G.hover = near ? G.hover + dt : 0;
      if (G.hover > 0.5) this.revealSignal();
    }
  }

  tapSignal() {
    const G = this.sig;
    if (this.scan) {
      this.app.ui.toast(G.found ? `You found it already: <b>${G.name}</b>.` : 'A faint signal. Travel to this dome and land to find what it is.', 3.5);
      return;
    }
    if (G.found) {
      this.app.ui.openSignal(this.signalCard(false, 0));
      return;
    }
    // glide down over it, and it is found
    this.focusTarget.set(G.x, 0, G.z);
    this.hTarget = Math.min(this.hTarget, 150);
  }

  revealSignal() {
    const G = this.sig, S = this.app.save;
    if (G.found) return;
    G.found = true;
    if (!S.signals.includes(G.id)) S.signals.push(G.id);
    S.crystals += 30;
    // all five signals of a dome: its whole story, and a bonus
    const inDome = S.signals.filter((s) => s.startsWith(this.O.di + ':')).length;
    const bonus = inDome >= 5 ? 100 : 0;
    S.crystals += bonus;
    this.app.saveNow();
    G.ring.material.color.copy(glow(0xffd27a, 2));
    if (G.beam) G.beam.material.color.copy(glow(0xffd27a, 1.3));
    G.el.classList.add('found');
    G.el.querySelector('b').textContent = '✓ ' + G.name;
    this.app.sfx.play('chest');
    this.app.flash(0.3);
    this.app.ui.openSignal(this.signalCard(true, bonus));
  }

  signalCard(fresh, bonus) {
    const S = this.app.save;
    return { name: this.sig.name, lore: this.sig.lore, world: this.O.name, dome: this.O.T.dome, found: S.signals.filter((s) => s.startsWith(this.O.di + ':')).length, fresh, bonus };
  }

  // Sol's heart: dive into the black sun
  diveHeart() {
    if (this.heartDive || this.launching || !this.solCore) return;
    this.heartDive = { t: 0, from: this.camera.position.clone() };
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.app.sfx.play('portal');
  }

  // the on-screen buttons: hold to keep turning or tilting
  camHold(y, p) {
    this.spin.y = y;
    this.spin.p = p;
    this.goal = null;
    // a tap still moves the view a little
    this.yaw += y * 0.12;
    this.tilt = clamp(this.tilt + p * 0.08, 0.3, 1.5);
  }

  camRelease() {
    this.spin.y = this.spin.p = 0;
  }

  // face north again, at the usual tilt
  camReset() {
    this.goal = { yaw: Math.round(this.yaw / TAU) * TAU, tilt: 0.95 };
  }

  leave() {
    this.active = false;
    this.app.ui.scanFx(false);
    if (this.onKey) {
      removeEventListener('keydown', this.onKey);
      removeEventListener('keyup', this.onKey);
      this.app.canvas.removeEventListener('contextmenu', this.onCtx);
    }
    this.camRelease();
    for (const L of this.labels) L.el.style.display = 'none';
  }

  toggle2D() {
    this.mode2d = !this.mode2d;
    this.seaMat.uniforms.u2D.value = this.mode2d ? 1 : 0;
    return this.mode2d;
  }

  launch(mid, cb) {
    const pin = this.pins.find((p) => p.mid === mid);
    this.launching = { t: 0, cb, warped: false, pos: pin ? pin.p.clone() : new THREE.Vector3() };
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.app.sfx.play('whoosh');
  }

  // ---------------------------------------------------------------- input
  down(e) {
    this.app.ui.hoverTip(null);
    // a new gesture starts clean: fingers lifted in another view never reached this one
    if (e.isPrimary) this.pointers.clear();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0, turn: e.button === 2 || e.button === 1 || e.shiftKey || e.ctrlKey });
    this.glide.set(0, 0);
    this.lastPanT = performance.now();
  }

  // what a mouse over the map points at: a name to show by the pointer (null: nothing to click)
  hoverAt(x, y) {
    if (this.launching || this.heartDive || this.starDive) return null;
    const rect = this.app.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera((this._hv || (this._hv = new THREE.Vector2())).set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
    if (this.solCore && this.raycaster.intersectObject(this.solCore, false)[0]) return 'Sol · dive into its heart';
    const ray = this.raycaster.ray;
    if (this.inside) {
      const i = this.inside.nodes.findIndex((N, k) => ray.distanceToPoint(this.inside.spot(k)) < 6);
      const T = i >= 0 && this.starInfo().trials[i];
      return T ? (T.name || 'A trial') + ' · see the trial' : null;
    }
    if (this.link && ray.distanceToPoint(this.link.pos) < 16) return `The star of ${this.w.name} · look inside`;
    const rel = this.link && this.link.entries.find((q) => ray.distanceToPoint(q.c) < 10);
    if (rel) return rel.kind === 'stage' ? `${rel.name} · see the stage` : rel.kind === 'sleep' ? `${rel.name} · asleep for now` : `${rel.name} · see the place`;
    const hit = this._hh || (this._hh = new THREE.Vector3());
    if (!ray.intersectPlane(this._ground, hit)) return null;
    const hs = (this.hidden || []).find((s) => s.found && s.marker && Math.hypot(hit.x - s.x, hit.z - s.z) < 14);
    if (hs) return `${hs.H.name} · open`;
    const pin = this.pins.find((q) => Math.hypot(hit.x - q.p.x, hit.z - q.p.z) < 16);
    if (pin) return `${MISSIONS[pin.mid].name} · see the stage`;
    return null;
  }

  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p) {
      // a mouse moving with no button down: a pointer and a name over what can be clicked
      if (e.pointerType === 'mouse') this.app.ui.hoverTip(this.hoverAt(e.clientX, e.clientY), e.clientX, e.clientY);
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const before = Math.hypot(a.x - b.x, a.y - b.y), angB = Math.atan2(b.y - a.y, b.x - a.x), midB = (a.y + b.y) / 2;
      p.x = e.clientX;
      p.y = e.clientY;
      const after = Math.hypot(a.x - b.x, a.y - b.y), angA = Math.atan2(b.y - a.y, b.x - a.x), midA = (a.y + b.y) / 2;
      if (before > 10 && after > 10) this.zoomBy(before / after, (a.x + b.x) / 2, (a.y + b.y) / 2);
      // twist two fingers to turn the map, move both up or down to tilt it
      let dA = angA - angB;
      if (dA > Math.PI) dA -= TAU;
      if (dA < -Math.PI) dA += TAU;
      this.yaw += dA;
      this.tilt = clamp(this.tilt + (midA - midB) * 0.004, 0.3, 1.5);
      this.goal = null;
      p.moved += 99;
      return;
    }
    const px = p.x, py = p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    p.moved += Math.abs(dx) + Math.abs(dy);
    if (p.turn) {
      this.yaw += dx * 0.006;
      this.tilt = clamp(this.tilt + dy * 0.004, 0.3, 1.5);
      this.goal = null;
      return;
    }
    // pan: the ground under the finger stays under it, however the view is tilted (the old pan moved
    // the land half as fast again as the hand, and felt slippery on a phone). A step is capped, so a
    // finger near the horizon cannot throw the map; off the ground, the plain pan along the view
    const k = this.h * 0.0019, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    let mx, mz;
    const A = this.groundAt(px, py, this._pa || (this._pa = new THREE.Vector3())), B = A && this.groundAt(e.clientX, e.clientY, this._pb || (this._pb = new THREE.Vector3()));
    if (A && B) {
      mx = A.x - B.x;
      mz = A.z - B.z;
      const cap = (Math.abs(dx) + Math.abs(dy)) * k * 3, len = Math.hypot(mx, mz);
      if (len > cap && len > 0) {
        mx *= cap / len;
        mz *= cap / len;
      }
    } else {
      const fz = dy * k * (this.mode2d ? 1 : 1.3);
      mx = -(dx * k * cy + fz * sy);
      mz = -(-dx * k * sy + fz * cy);
    }
    this.focusTarget.x += mx;
    this.focusTarget.z += mz;
    this.focus.x += mx;
    this.focus.z += mz;
    this.keepInside(this.focusTarget);
    this.keepInside(this.focus);
    // how fast the hand moves, for the glide after it lets go
    const now = performance.now(), el = Math.max(8, now - (this.lastPanT || now)) / 1000;
    this.lastPanT = now;
    this.glide.lerp(this._gv.set((mx / el) * 0.6, (mz / el) * 0.6), 0.5);
  }

  // the gyroscope: the phone's turn and tilt turn and tilt the map
  gyro(dYaw, dPitch) {
    if (this.launching || this.heartDive) return;
    this.yaw += dYaw;
    this.tilt = clamp(this.tilt + dPitch, 0.3, 1.5);
    this.goal = null;
  }

  keepInside(v) {
    const d = Math.hypot(v.x, v.z);
    if (d > HALF * 0.95) {
      v.x *= (HALF * 0.95) / d;
      v.z *= (HALF * 0.95) / d;
    }
  }

  // the point on the ground under a screen point (null if the sky)
  groundAt(cx, cy, out) {
    const rect = this.app.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(this._gp.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1), this.camera);
    return this.raycaster.ray.intersectPlane(this._ground, out);
  }

  up(e) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (!p || p.turn || p.moved < 8 || performance.now() - (this.lastPanT || 0) > 90) this.glide.set(0, 0);
    if (p && p.moved < 8 && this.pointers.size === 0) this.tap(e.clientX, e.clientY, e.pointerType === 'touch');
  }

  wheel(e) {
    this.zoomBy(wheelFactor(e, 0.0013), e.clientX, e.clientY);
  }

  zoomBy(f, cx, cy) {
    const h0 = this.hTarget;
    this.hTarget *= f;
    // zoomed out to the edge, the map stays (a wheel spun a little too far used to throw the player
    // out of the world): the way out is the Leave button, and a note shows it
    if (this.hTarget > H_MAX * 1.02 && f > 1) this.app.ui.nudgeLeave();
    // a scan cannot see close up: to land, you have to travel there
    const lo = this.scan ? 170 : H_MIN;
    if (this.scan && this.hTarget < lo && !this.warnedNear) {
      this.warnedNear = true;
      this.app.ui.toast('The signal is too weak to see closer. Travel there to land.', 3);
    }
    this.hTarget = clamp(this.hTarget, lo, H_MAX);
    // the spot under the cursor stays under it (in to it, or out from it)
    if (cx !== undefined && !this.launching && this.groundAt(cx, cy, this._zp)) {
      const r = this.hTarget / h0;
      this.focusTarget.x = this._zp.x + (this.focusTarget.x - this._zp.x) * r;
      this.focusTarget.z = this._zp.z + (this.focusTarget.z - this._zp.z) * r;
      this.keepInside(this.focusTarget);
    }
    // in Sol: zooming right in near the core goes inside it
    if (this.solCore && f < 1 && this.hTarget <= 75 && Math.hypot(this.focus.x, this.focus.z) < 110) this.diveHeart();
  }

  tap(x, y, touch = false) {
    if (this.launching) return;
    const rect = this.app.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
    if (this.solCore && this.raycaster.intersectObject(this.solCore, false)[0]) {
      this.diveHeart();
      return;
    }
    // the world's star, then a relic itself (what the finger is on, however the view is tilted)
    const ray = this.raycaster.ray;
    // (inside the star: a trial's crystal)
    if (this.inside) {
      const i = this.inside.nodes.findIndex((N, k) => ray.distanceToPoint(this.inside.spot(k)) < 6);
      if (i >= 0) {
        this.insideSel = i;
        this.insideCard();
        this.app.sfx.play('pickup');
      }
      return;
    }
    if (this.starDive) return;
    if (this.link && ray.distanceToPoint(this.link.pos) < 16) {
      this.openStar();
      return;
    }
    const rel = this.link && this.link.entries.find((e) => ray.distanceToPoint(e.c) < 10);
    if (rel) {
      this.relicTap(rel);
      return;
    }
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return;
    const hs = (this.hidden || []).find((s) => s.found && s.marker && Math.hypot(hit.x - s.x, hit.z - s.z) < 14);
    if (hs) {
      this.openHidden(hs.H.id);
      return;
    }
    const pin = this.pins.find((p) => Math.hypot(hit.x - p.p.x, hit.z - p.p.z) < 16);
    if (pin) {
      this.app.selMission = pin.mid;
      this.focusTarget.set(pin.p.x, 0, pin.p.z);
      this.hTarget = 140;
      this.app.ui.openWorld(this.id);
      this.app.sfx.play('rare');
      return;
    }
    // anywhere else: glide there (with a mouse only: on a phone a light touch to stop the map, or a
    // tap that just missed a relic, sent it sliding away)
    if (!touch) this.focusTarget.set(hit.x, 0, hit.z);
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 58 : 45;
    this.camera.updateProjectionMatrix();
    this.vw = w;
    this.vh = h;
  }

  // ---------------------------------------------------------------- frame
  update(dt) {
    this.t += dt;
    const t = this.t;
    this.seaMat.uniforms.uTime.value = t;
    if (this.swirl) this.swirl.uniforms.uTime.value = t;
    if (this.sig) this.updateSignal(dt);
    if (this.fog) this.updateFog(dt, t);
    if (this.solRing) {
      const b = heartbeat(t);
      this.solRing.rotation.z = t * 0.2;
      this.solRing.scale.setScalar(1 + b * 0.04);
      this.solRing.material.color.copy(glow(0xffb070, 2.4 + b * 1.6));
      this.coreMat.uniforms.uTime.value = t;
      this.coreMat.uniforms.uBeat.value = b;
      this.sparkMat.uniforms.uTime.value = t;
    }
    for (const L of this.leyLines || []) {
      const S = this.app.save.stars;
      L.mat.uniforms.uTime.value = t;
      const lit = (S[L.from] || 0) > 0, done = lit && (S[L.to] || 0) > 0;
      L.mat.uniforms.uLit.value = damp(L.mat.uniforms.uLit.value, lit ? 1 : 0, 3, dt);
      L.mat.uniforms.uDone.value = damp(L.mat.uniforms.uDone.value, done ? 1 : 0, 3, dt);
      L.mat.uniforms.uC.value.set(done ? 0xffd27a : lit ? 0x8ff0ff : 0x8a96b8);
      // sparks run along every road: dim while it is locked (energy waiting), bright once open,
      // gold once both its stages are won
      if (L.sparks) {
        L.sparks.color.set(done ? 0xffe0a0 : lit ? 0x9ff6ff : 0x5f74b8);
        L.sparks.update(t);
      }
    }
    // the relics: asleep until their stage opens, awake in the world's aura, gold once won
    const dbh = this.app.renderer.getDrawingBufferSize(this._dbs || (this._dbs = new THREE.Vector2())).y;
    for (const p of this.pins) {
      const M = MISSIONS[p.mid];
      const open = !M.requires || (this.app.save.stars[M.requires] || 0) > 0;
      const cleared = (this.app.save.stars[p.mid] || 0) > 0;
      p.relic.update(t, dt, cleared ? 'won' : open ? 'open' : 'locked', this.app.selMission === p.mid, dbh, p.accent);
    }
    for (const r of this.sleepers || []) r.update(t, dt, 'sealed', false, dbh);
    for (const r of this.shrines || []) r.update(t, dt, 'dormant', false, dbh);
    this.updateLink(t);
    // the light-ship drifts over the land
    const a = t * 0.12;
    this.ship.position.set(Math.cos(a) * HALF * 0.35, 45, Math.sin(a) * HALF * 0.35);
    this.ship.rotation.y = -a;
    this.shipBody.rotation.z = 0.2;

    // a full day over the map in four minutes
    if (this.dn) {
      // one loop of the infinity in a minute; the whole figure turns once in six, so every land gets day
      const D = this.dn;
      const K = earthSky(performance.now() / 1000, this._sky || (this._sky = {}));
      D.s = K.s;
      D.phi = K.phi;
      const S = this.lemPos(D.s, D.phi, this._sp || (this._sp = new THREE.Vector2()));
      const M = this.lemPos(D.s + Math.PI / 2, D.phi, this._mp || (this._mp = new THREE.Vector2()));
      D.path.rotation.y = D.phi;
      D.sl.position.set(S.x, 300, S.y);
      D.sl.target.position.set(S.x, 0, S.y);
      D.ml.position.set(M.x, 300, M.y);
      D.ml.target.position.set(M.x, 0, M.y);
      D.sunBall.position.set(S.x, 140, S.y);
      D.moonBall.position.set(M.x, 120, M.y);
      D.sunCone.position.set(S.x, 70, S.y);
      D.moonCone.position.set(M.x, 60, M.y);
      this.seaMat.uniforms.uSun.value.copy(S);
      this.seaMat.uniforms.uMoonP.value.copy(M);
    }

    // turning and tilting
    this.yaw += this.spin.y * dt * 1.4;
    this.tilt = clamp(this.tilt + this.spin.p * dt * 0.9, 0.3, 1.5);
    if (this.goal) {
      this.yaw = damp(this.yaw, this.goal.yaw, 4, dt);
      this.tilt = damp(this.tilt, this.goal.tilt, 4, dt);
      if (Math.abs(this.yaw - this.goal.yaw) < 0.002) this.goal = null;
    }
    this.app.ui.camNeedle(this.yaw);
    let pitch = this.mode2d ? 1.5 : this.tilt;
    const L = this.launching;
    if (L) {
      L.t += dt;
      this.focusTarget.copy(L.pos);
      this.hTarget = lerp(140, 12, clamp(L.t / 0.9, 0, 1));
      pitch = 0.95 + 0.4 * clamp(L.t / 0.9, 0, 1);
      if (L.t > 0.55 && !L.warped) {
        L.warped = true;
        this.app.ui.warp();
        this.app.sfx.play('warp');
      }
      if (L.t > 1.0 && !L.done) {
        L.done = true;
        setTimeout(L.cb, 0);
      }
    }
    if (!L && this.pointers.size === 0 && this.glide.lengthSq() > 1) {
      this.focusTarget.x += this.glide.x * dt;
      this.focusTarget.z += this.glide.y * dt;
      this.keepInside(this.focusTarget);
      this.glide.multiplyScalar(Math.exp(-dt * 4.5));
    }
    const k = L ? 5 : 3.2;
    this.focus.x = damp(this.focus.x, this.focusTarget.x, k, dt);
    this.focus.z = damp(this.focus.z, this.focusTarget.z, k, dt);
    // (a pinch is answered at once; a glide to a place stays soft)
    this.h = damp(this.h, this.hTarget, !L && this.pointers.size >= 2 ? 24 : k, dt);
    this.pitch = damp(this.pitch ?? pitch, pitch, 4, dt);
    const cam = this.camera;
    const cp = Math.cos(this.pitch) * this.h;
    cam.position.set(this.focus.x + Math.sin(this.yaw) * cp, Math.sin(this.pitch) * this.h, this.focus.z + Math.cos(this.yaw) * cp);
    // never inside a mountain when the view is tilted low
    const ground = Math.max(0, this.heightAt(cam.position.x, cam.position.z)) + 6;
    this.camFloor = Math.max(damp(this.camFloor ?? ground, ground, 5, dt), ground - 3);
    if (cam.position.y < this.camFloor) cam.position.y = this.camFloor;
    cam.up.set(0, 1, 0);
    cam.lookAt(this.focus.x, 0, this.focus.z);
    if (this.heartDive) {
      // diving into Sol: straight at the core, a warp, and we are inside
      const D = this.heartDive, core = this.solCore.position;
      D.t += dt;
      const k = Math.min(1, D.t / 1.2), e = k * k * (3 - 2 * k);
      cam.position.lerpVectors(D.from, core, e * 0.92);
      cam.lookAt(core);
      if (D.t > 0.7 && !D.warped) {
        D.warped = true;
        this.app.ui.warp();
        this.app.sfx.play('warp');
      }
      if (D.t > 1.2 && !D.done) {
        D.done = true;
        setTimeout(() => this.ow.enterHeart(), 0);
      }
    }
    // diving into the world's star: straight at it, a warp, and we are inside
    if (this.starDive && this.link) {
      const D = this.starDive, core = this.link.pos;
      D.t += dt;
      const k = Math.min(1, D.t / 1.2), e = k * k * (3 - 2 * k);
      cam.position.lerpVectors(D.from, core, e * 0.94);
      cam.lookAt(core);
      if (D.t > 0.75 && !D.warped) {
        D.warped = true;
        this.app.ui.warp();
        this.app.sfx.play('warp');
      }
      if (D.t > 1.25 && !D.done) {
        D.done = true;
        setTimeout(() => this.starDive && this.showInside(), 0);
      }
    }
    // inside it: the view holds before the three trials, drifting a little
    if (this.inside && this.link) {
      const c = this.link.pos;
      // (the card covers the right of a wide screen, the bottom of an upright one: the camera stands
      // back and to the side, so the trials sit clear of it)
      const wide = this.vw > this.vh;
      cam.position.set(c.x + INSIDE_CAM.x + (wide ? 11 : 0) + Math.sin(t * 0.12) * 2, c.y + INSIDE_CAM.y + (wide ? 0 : -9) + Math.sin(t * 0.17), c.z + INSIDE_CAM.z + (wide ? 26 : 34));
      cam.lookAt(c.x + (wide ? 11 : 0), c.y + (wide ? 1 : -9), c.z);
      cam.updateMatrixWorld(); // (the trials' names follow this frame's view, not the last one's)
      this.inside.update(t, this.starInfo().trials.map((x) => x.state), this.insideSel);
    }
    this.updateLabels();
  }

  updateLabels() {
    const v = new THREE.Vector3();
    const big = this.h < 260;
    for (const L of this.labels) {
      v.copy(L.p).project(this.camera);
      // (inside the star only its trials are named; outside it, they are not there)
      const vis = this.active && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && (this.inside ? L.kind === 'trial' : L.kind !== 'trial');
      L.el.style.display = vis ? 'block' : 'none';
      if (vis) {
        L.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * this.vw}px, ${(-v.y * 0.5 + 0.5) * this.vh}px) translate(-50%, -100%)`;
        L.el.classList.toggle('small', !big);
        if (this.fog && L.kind === 'region') L.el.classList.toggle('lit', !!this.grid && this.grid.lit.has(L.info.name));
      }
    }
  }

  dispose() {
    this.app.ui.hoverTip(null);
    if (this.fog && this.fog.unsaved) this.saveFog();
    for (const L of this.labels) L.el.remove();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
  }
}
