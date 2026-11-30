// Keeping progress safe. Browsers may clear a site's storage (Safari wipes it after 7 days
// of use without a visit), so the game asks the browser to keep it, can be installed as an
// app (Home Screen apps keep their storage), and now and then reminds the player to back up.
import * as Save from './save.js';

export class Keep {
  constructor(app) {
    this.app = app;
    this.deferred = null; // the browser's install prompt, held for our own button
    this.persisted = false;
    this.standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
    this.ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    this.safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferred = e;
      app.ui.refreshAccount?.();
    });
    window.addEventListener('appinstalled', () => {
      this.deferred = null;
      this.standalone = true;
      this.persist();
      app.ui.refreshAccount?.();
    });
    try {
      navigator.storage?.persisted?.().then((p) => (this.persisted = !!p)).catch(() => {});
    } catch (e) { /* not offered here */ }
  }

  // ask once there is progress worth keeping (most browsers decide quietly)
  async persist() {
    try {
      if (navigator.storage?.persist && !this.persisted) this.persisted = await navigator.storage.persist();
    } catch (e) { /* not offered here */ }
    return this.persisted;
  }

  get canInstall() {
    return !!this.deferred;
  }

  async install() {
    const d = this.deferred;
    if (!d) return false;
    this.deferred = null;
    try {
      d.prompt();
      const c = await d.userChoice;
      return c && c.outcome === 'accepted';
    } catch (e) {
      return false;
    }
  }

  // is anything keeping this save if the browser clears the site?
  get safe() {
    const S = this.app.save;
    const recentCode = S.codeAt && Date.now() - S.codeAt < 14 * 864e5;
    // Safari's 7-day rule is not lifted by persist(); an installed app is
    if (this.standalone || recentCode) return true;
    return this.persisted && !this.safari && !this.ios;
  }

  // a gentle reminder on the map: progress worth keeping, nothing keeping it, not more than weekly
  nudge() {
    const S = this.app.save;
    const stars = Object.values(S.stars).reduce((a, b) => a + b, 0);
    if (stars < 4 || this.safe) return false;
    const now = Date.now();
    if (S.nudgeAt && now - S.nudgeAt < 7 * 864e5) return false;
    S.nudgeAt = now;
    Save.save();
    this.app.ui.saveNudge();
    return true;
  }
}
