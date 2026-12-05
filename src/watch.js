// The Watch missions (the games' link, phase 2): on a world the Watch fights on, a linked player who has
// won its chapter in Sealwatch may fight beside the Watch. Three Watch posts stand round the floor and
// hold the line with you: each fires a beam of pale light at the nearest foe in reach, and at the boss.
// Code-drawn posts (a steel base, a mast, the Watch's light, a banner with Orion's three stars). The beams
// are solid, normal-blended light: added light vanished on bright floors.
import * as THREE from 'three';
import { TAU } from './util.js';

export const WATCH_POST_R = 6.5, WATCH_REACH = 16, WATCH_EVERY = 0.55, WATCH_DMG = 14, WATCH_BOSS = 0.5;
const WATCH_BLUE = 0xa8d8ff, WATCH_STEEL = 0x5a6a80;

export function makeWatchTwist(m) {
  return m.def.twist === 'watch' ? new WatchPosts(m) : null;
}

class WatchPosts {
  constructor(m) {
    this.m = m;
    this.g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: WATCH_STEEL, metalness: 0.7, roughness: 0.35 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xdfe8f6, metalness: 0.5, roughness: 0.3 });
    const light = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, emissive: WATCH_BLUE, emissiveIntensity: 1.4, roughness: 0.3 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x23406e, roughness: 0.8, side: THREE.DoubleSide });
    const star = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: WATCH_BLUE, emissiveIntensity: 0.8, side: THREE.DoubleSide });
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xd8eeff, transparent: true, opacity: 0, depthWrite: false });
    const beamGeo = new THREE.CylinderGeometry(0.07, 0.07, 1, 6, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
    this.posts = [];
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 3, x = Math.cos(a) * WATCH_POST_R, z = Math.sin(a) * WATCH_POST_R;
      const p = new THREE.Group();
      p.position.set(x, 0, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 8), steel);
      base.position.y = 0.25;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 24).rotateX(Math.PI / 2), trim);
      ring.position.y = 0.52;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.2, 8), steel);
      mast.position.y = 2.1;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), light);
      orb.position.y = 3.95;
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20), trim);
      cage.position.y = 3.95;
      // the banner, with Orion's three stars in a slanted row
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), cloth);
      banner.position.set(0.5, 2.6, 0);
      for (let k = 0; k < 3; k++) {
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.07, 6), star);
        s.position.set(0.32 + k * 0.18, 2.8 - k * 0.12, 0.01);
        p.add(s);
      }
      p.add(base, ring, mast, orb, cage, banner);
      const beam = new THREE.Mesh(beamGeo, this.beamMat.clone());
      beam.visible = false;
      this.g.add(p, beam);
      this.posts.push({ x, z, orb, cage, banner, beam, t: WATCH_EVERY * (0.3 + i * 0.25), fade: 0 });
    }
    m.scene.add(this.g);
    m.app.ui.banner('BESIDE THE WATCH', 'Three Watch posts hold the line with you · their beams strike the nearest foe, and the boss', 3.4, true);
  }

  update(dt) {
    const m = this.m, B = m.boss, clock = m.clock || 0;
    if (m.phase !== 'play') return;
    for (const P of this.posts) {
      P.cage.rotation.y += dt * 1.6;
      P.orb.rotation.y -= dt * 2.2;
      P.banner.rotation.y = Math.sin(clock * 1.7 + P.x) * 0.25;
      if (P.fade > 0) {
        P.fade = Math.max(0, P.fade - dt);
        P.beam.material.opacity = 0.85 * (P.fade / 0.14);
        if (!P.fade) P.beam.visible = false;
      }
      P.t -= dt;
      if (P.t > 0) continue;
      P.t = WATCH_EVERY;
      // the nearest foe in reach, else the boss if it is near
      let best = null, bd = WATCH_REACH * WATCH_REACH;
      for (const e of m.query(P.x, P.z, WATCH_REACH)) {
        if (e.dead || e.fixed || e.under) continue;
        const d = (e.x - P.x) ** 2 + (e.z - P.z) ** 2;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      const dmg = WATCH_DMG * m.stats.dmg;
      let tx, tz;
      if (best) {
        const d = Math.sqrt(bd) || 1;
        m.hit(best, dmg, ((best.x - P.x) / d) * 2, ((best.z - P.z) / d) * 2);
        tx = best.x;
        tz = best.z;
      } else if (B && B.active && !B.dead && (B.x - P.x) ** 2 + (B.z - P.z) ** 2 < (WATCH_REACH + B.r) ** 2) {
        m.hitBoss(dmg * WATCH_BOSS);
        tx = B.x;
        tz = B.z;
      } else continue;
      // the beam, from the post's light to what it struck
      const from = new THREE.Vector3(P.x, 3.95, P.z), to = new THREE.Vector3(tx, 0.8, tz);
      P.beam.position.copy(from);
      P.beam.lookAt(to);
      P.beam.scale.set(1, 1, from.distanceTo(to));
      P.beam.visible = true;
      P.fade = 0.14;
    }
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }
}
