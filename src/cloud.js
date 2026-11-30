// Optional account saves through the WordPress site the game is embedded in
// (the "Domeworlds Saves" plugin). It only switches on when the page passes ?wp=<admin-ajax path>
// on the same origin. The local save always stays the source of truth: any failure here is
// silent and loses nothing, and the account copy is merged, never blindly overwritten.
import * as Save from './save.js';

function ajaxUrl() {
  try {
    const p = new URLSearchParams(location.search).get('wp');
    // only a same-origin path to admin-ajax.php is accepted
    if (p && /^\/[\w\-./]*admin-ajax\.php$/.test(p)) return p;
  } catch (e) { /* no URL params */ }
  return null;
}

export class Cloud {
  constructor(app) {
    this.app = app;
    this.url = ajaxUrl();
    this.state = this.url ? 'checking' : 'off'; // off | checking | guest | signed | error
    this.name = '';
    this.nonce = '';
    this.loginUrl = '';
    this.registerUrl = '';
    this.lastSync = 0;
    this.busy = false;
    this.timer = null;
    this.adopting = false;
    if (this.url) Save.onSave(() => this.schedule());
  }

  async post(action, fields = {}) {
    const body = new FormData();
    body.append('action', action);
    for (const k in fields) body.append(k, fields[k]);
    const r = await fetch(this.url, { method: 'POST', body, credentials: 'same-origin', cache: 'no-store' });
    if (r.status === 403) return { forbidden: true };
    const j = await r.json().catch(() => null);
    if (!j || !j.success) throw new Error('request failed');
    return j.data || {};
  }

  // who is signed in: asked at runtime, never baked into the (cacheable) page
  async session() {
    let back = location.href;
    try {
      back = window.top.location.href; // same-origin: come back to the page that embeds the game
    } catch (e) { /* cross-origin parent */ }
    const s = await this.post('domeworlds_session', { back });
    if (s.loggedIn) {
      this.state = 'signed';
      this.name = String(s.name || '');
      this.nonce = String(s.nonce || '');
    } else {
      this.state = 'guest';
      this.loginUrl = String(s.loginUrl || '');
      this.registerUrl = String(s.registerUrl || '');
    }
  }

  async init() {
    if (!this.url) return;
    try {
      await this.session();
      if (this.state === 'signed') await this.sync();
    } catch (e) {
      this.state = 'error';
    }
    this.app.ui.refreshAccount?.();
  }

  // pull the account copy, merge it with this device, push the result back
  async sync(retry = true) {
    if (this.state !== 'signed' || this.busy) return false;
    this.busy = true;
    try {
      const got = await this.post('domeworlds_load', { nonce: this.nonce });
      if (got.forbidden) {
        // the nonce expired: ask again once
        this.busy = false;
        if (!retry) return false;
        await this.session();
        return this.sync(false);
      }
      const local = this.app.save;
      const merged = got.save ? Save.merge(local, got.save) : Save.sanitize(local);
      const changed = JSON.stringify(Save.exportCode(merged)) !== JSON.stringify(Save.exportCode(local));
      if (changed) {
        this.adopting = true;
        Save.adopt(merged);
        this.adopting = false;
        this.app.onSaveReplaced?.();
      }
      const put = await this.post('domeworlds_store', { nonce: this.nonce, save: JSON.stringify(this.app.save) });
      if (put.forbidden && retry) {
        this.busy = false;
        await this.session();
        return this.sync(false);
      }
      this.lastSync = Date.now();
      this.state = 'signed';
      return true;
    } catch (e) {
      this.adopting = false;
      return false;
    } finally {
      this.busy = false;
      this.app.ui.refreshAccount?.();
    }
  }

  // after every local save, sync a little later (many saves in a row become one request)
  schedule() {
    if (this.state !== 'signed' || this.adopting) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.sync(), 6000);
  }

  // leave the game for the site's own sign-in page (no password ever passes through the game)
  signIn(register = false) {
    const url = register && this.registerUrl ? this.registerUrl : this.loginUrl;
    if (!url) return;
    Save.save();
    try {
      window.top.location.href = url;
    } catch (e) {
      location.href = url;
    }
  }
}
