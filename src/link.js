// The games' link: a player may link Domeworlds with Sealwatch, the platform's other game in the same
// story (the Watch, holding the gates the dome's worlds open). It is the player's choice: off unless
// they turn it on (a switch in Settings, and one invitation once they have played both games), and only
// for a signed-in account, which carries it. Each game keeps a small block on the account that the other
// reads (link ops on the stats worker): the heroes the story has freed, the worlds freed, the chapters
// won. Linked:
// - the heroes the story frees in either game join you in both (bought ones stay in their own game);
// - a Sealwatch chapter won leaves the Watch's mark on its world here (rubies), and all three marks
//   open the Watch Insignia, a look for every hero;
// - the three worlds the Watch fights on (Orion, the Pleiades, Sirius) get a way to Sealwatch.
// Unlinked, nothing in the game changes, and nothing already earned is taken away.
import { HEROES, LIBERATED_BY, WATCH, WATCH_HEROES } from './data.js';
import * as Save from './save.js';

export class Link {
  constructor(app) {
    this.app = app;
    this.on = false;
    this.sw = null; // Sealwatch's block (null: never played, or not signed in)
    this.ready = false; // (the account's answer has come)
    this.sentMine = '';
  }

  signed() {
    const c = this.app.cloud;
    return !!(c && c.state === 'signed' && c.api);
  }

  // the block this game shares: heroes freed by play (a stage won or a goal met, never bought), worlds freed
  mine() {
    const S = this.app.save;
    const heroes = Object.values(HEROES).filter((h) => {
      if (!S.heroes.includes(h.id)) return false;
      const u = h.unlock;
      if (!u) return true; // (Lyra, the first)
      return (u.mission && (S.stars[u.mission] || 0) > 0) || (u.goal && S.goals.includes(u.goal));
    }).map((h) => h.id);
    const worlds = Object.entries(LIBERATED_BY).filter(([, m]) => (S.stars[m] || 0) > 0).map(([w]) => w);
    // (the Watch missions won here, by their chapter: Sealwatch may honour them)
    const watch = Object.keys(WATCH).filter((ch) => (S.stars[WATCH[ch].mission] || 0) > 0);
    return { v: 1, heroes, worlds, watch };
  }

  // the account's link: its switch and Sealwatch's block; then this game's block is shared, and if
  // linked, what Sealwatch brings is taken in
  async pull() {
    if (!this.signed()) {
      this.on = false;
      this.sw = null;
      this.ready = false;
      return;
    }
    try {
      const r = await this.app.cloud.api({ op: 'linkget', token: this.app.cloud.token });
      if (r && !r.error) {
        this.on = !!r.on;
        this.sw = (r.links && r.links.sw) || null;
        this.ready = true;
      }
    } catch (e) { /* offline: as it was */ }
    this.pulledAt = Date.now();
    await this.share();
    // (what the Watch brings is taken on the map, not in the middle of a battle: visit() takes it there)
    if (this.app.mode !== 'overworld' || this.app.mission) return;
    if (this.on) this.apply();
    // the invitation, once, on the map (signed in, Sealwatch played, never answered)
    else if (this.wantsInvite()) setTimeout(() => this.app.ui.linkInvite?.(), 2500);
  }

  // back on the map: the account read again now and then (Sealwatch may have been played meanwhile),
  // else this game's block shared if a win changed it
  visit() {
    if (!this.signed()) return;
    if (Date.now() - (this.pulledAt || 0) > 60000) this.pull();
    else {
      this.share();
      if (this.on) this.apply();
      else if (this.wantsInvite()) setTimeout(() => this.app.ui.linkInvite?.(), 2500);
    }
  }

  // this game's block, sent when it has changed
  async share() {
    if (!this.signed()) return;
    const m = JSON.stringify(this.mine());
    if (m === this.sentMine) return;
    try {
      const r = await this.app.cloud.api({ op: 'linkput', token: this.app.cloud.token, game: 'dw', link: JSON.parse(m) });
      if (r && !r.error) this.sentMine = m;
    } catch (e) { /* the next time */ }
  }

  async set(on) {
    if (!this.signed()) return false;
    try {
      const r = await this.app.cloud.api({ op: 'linkset', token: this.app.cloud.token, on: !!on });
      if (r && !r.error) {
        this.on = !!r.on;
        if (this.on) this.apply(true);
        this.app.ui.refreshPause?.();
        return true;
      }
    } catch (e) { /* offline */ }
    return false;
  }

  // what the Watch brings, when linked: its heroes, and its marks
  apply(loud = false) {
    const S = this.app.save, ui = this.app.ui, said = [];
    // (not while the player chooses between this device's progress and the account's: the save may change)
    if (!this.on || this.app.cloud.choice) return;
    if (!this.sw) {
      if (loud) ui.toast('Your games are linked: what you win in Sealwatch will show here', 3.2);
      return;
    }
    for (const id of this.sw.heroes || []) {
      if (!HEROES[id] || !WATCH_HEROES.includes(id) || S.heroes.includes(id)) continue;
      S.heroes.push(id);
      said.push(`<b>${HEROES[id].name}</b> joins you from the Watch`);
    }
    S.marks = S.marks || [];
    for (const ch of this.sw.chapters || []) {
      const W = WATCH[ch];
      if (!W || S.marks.includes(ch)) continue;
      S.marks.push(ch);
      S.rubies += W.rubies;
      S.life.rubies = (S.life.rubies || 0) + W.rubies;
      said.push(`The Watch's mark on <b>${W.name}</b> · +${W.rubies} ♦`);
    }
    if (said.length) {
      Save.save();
      this.app.cloud.push?.();
      said.forEach((t, i) => setTimeout(() => ui.toast(t, 3.2), 600 + i * 3400));
      if (S.marks.length >= 3 && said.some((t) => t.includes('mark'))) setTimeout(() => ui.toast('<b>All three of the Watch\'s marks</b> · the Watch Insignia is yours: wear it from the Store', 4.5), 600 + said.length * 3400);
      ui.rubyCount?.();
    } else if (loud) ui.toast('Your games are linked: the Watch fights beside the dome', 3.2);
  }

  // the invitation, once: signed in, Sealwatch played, not linked yet, never answered
  wantsInvite() {
    const S = this.app.save;
    return this.ready && this.signed() && !this.on && !!this.sw && !S.linkAsked;
  }

  // the way to the Watch from a world it fights on (linked only): its chapter in Sealwatch
  watchOf(worldId) {
    if (!this.on) return null;
    const ch = Object.keys(WATCH).find((k) => WATCH[k].world === worldId);
    return ch ? { ch, ...WATCH[ch], marked: (this.app.save.marks || []).includes(ch) } : null;
  }
}

