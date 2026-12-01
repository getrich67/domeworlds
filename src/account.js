// Game accounts with passkeys: you sign in with Face ID, Touch ID or your device PIN. No password,
// no email. The stats worker keeps a chosen name, each passkey's public key and the save.
// The local save stays the source of truth: the account copy is merged into it (nothing earned on
// either side is lost), and it is never written over it without asking.
// For the first tests the accounts show only after a visit with ?acct=1 (remembered on that device).
import * as Save from './save.js';
import { API } from './telemetry.js';

const KEY = 'dw.acct';
const get = (k) => {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
};
const put = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch (e) { /* storage blocked */ }
};
const b64u = (buf) => {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

// on the game's own site (or a local test), in a browser with passkeys, once switched on
export function accountsAvailable() {
  const host = location.hostname;
  if (!API || !window.PublicKeyCredential || !navigator.credentials) return false;
  if (host !== 'play.thelightworkers.co.uk' && host !== 'localhost') return false;
  if (new URLSearchParams(location.search).has('acct')) put('dw.acctOn', '1');
  return get('dw.acctOn') === '1' || !!get(KEY);
}

// what went wrong, in words a player can use
function why(e) {
  const n = e && e.name, m = String((e && e.message) || '');
  if (n === 'NotAllowedError' || n === 'AbortError') return 'Cancelled. Try again whenever you like.';
  if (n === 'InvalidStateError') return 'This device already has a passkey for your account.';
  if (/expired/.test(m)) return 'That took a little long. Try again.';
  if (/unknown passkey/.test(m)) return 'That passkey is not one of ours any more.';
  if (/busy/.test(m)) return 'Many new accounts right now. Try again in a minute.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'No connection. Your progress is safe on this device.';
  return 'Something went wrong. Your progress is safe on this device.';
}

export class Account {
  constructor(app) {
    this.app = app;
    this.kind = 'pk';
    let s = null;
    try {
      s = JSON.parse(get(KEY) || 'null');
    } catch (e) { /* none */ }
    this.token = (s && s.token) || '';
    this.name = (s && s.name) || '';
    // this device holds a passkey for the account (no need to add one); entries from before this
    // was noted were made on the device that holds the passkey
    this.here = !!s && s.here !== false;
    this.state = this.token ? 'checking' : 'guest'; // guest | checking | signed | error
    this.lastSync = 0;
    this.busy = false;
    this.timer = null;
    this.adopting = false;
    this.opts = {}; // challenges fetched before the tap: new, login, add
    this.msg = '';
    this.choice = null; // an account save waiting for "combine or use the account's"
    Save.onSave(() => this.schedule());
  }

  async api(body) {
    const r = await fetch(API + '/acct', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' }, cache: 'no-store' });
    return r.json();
  }

  remember() {
    put(KEY, this.token ? JSON.stringify({ token: this.token, name: this.name, here: this.here }) : null);
  }

  refresh() {
    this.app.ui.refreshAccount?.();
  }

  async init() {
    if (!this.token) return;
    try {
      const r = await this.api({ op: 'load', token: this.token });
      if (r.error) return this.lost();
      this.name = r.name;
      this.state = 'signed';
      this.remember();
      await this.mergeIn(r.save, false);
    } catch (e) {
      this.state = 'error';
    }
    this.refresh();
  }

  // the session ended on the server (signed out elsewhere, or the account was deleted)
  lost() {
    this.token = '';
    this.state = 'guest';
    this.remember();
    this.refresh();
  }

  // iPhone allows a passkey only straight from a tap, so the challenges are fetched before it
  async prepare() {
    try {
      if (this.state === 'signed') this.opts.add = await this.api({ op: 'begin', kind: 'add', token: this.token });
      else {
        this.opts.login = await this.api({ op: 'begin', kind: 'login' });
        this.opts.new = await this.api({ op: 'begin', kind: 'new', name: this.app.save.nick || 'Lightworker' });
      }
      this.optsAt = Date.now();
    } catch (e) { /* offline: the buttons say so when tapped */ }
  }

  stale() {
    return !this.optsAt || Date.now() - this.optsAt > 4 * 60_000;
  }

  // the three ceremonies: each is called straight from a tap (no wait before the passkey sheet)
  create(name) {
    const o = this.opts.new;
    if (!o || o.error || this.stale()) {
      this.msg = 'One moment, then tap again.';
      this.prepare().then(() => this.refresh());
      return;
    }
    this.opts.new = null;
    const nm = String(name || '').trim().slice(0, 16) || 'Lightworker';
    const p = navigator.credentials.create({
      publicKey: {
        challenge: unb64u(o.challenge),
        rp: o.rp,
        user: { id: unb64u(o.user.id), name: nm, displayName: nm },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -8 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'preferred' },
        attestation: 'none',
        timeout: 120000,
      },
    });
    this.msg = '';
    return p
      .then(async (cred) => {
        const r = await this.api({ op: 'create', name: nm, resp: { id: cred.id, clientDataJSON: b64u(cred.response.clientDataJSON), attestationObject: b64u(cred.response.attestationObject) } });
        if (r.error) throw new Error(r.error);
        this.token = r.token;
        this.name = r.name;
        this.state = 'signed';
        this.here = cred.authenticatorAttachment !== 'cross-platform';
        this.remember();
        this.app.save.nick = this.app.save.nick || r.name;
        await this.push(); // this device's progress becomes the account's
        this.msg = 'Your account is ready: your progress is saved to it.';
      })
      .catch((e) => {
        this.msg = why(e);
      })
      .finally(() => {
        this.prepare().then(() => this.refresh());
        this.refresh();
      });
  }

  signIn() {
    const o = this.opts.login;
    if (!o || o.error || this.stale()) {
      this.msg = 'One moment, then tap again.';
      this.prepare().then(() => this.refresh());
      return;
    }
    this.opts.login = null;
    const p = navigator.credentials.get({ publicKey: { challenge: unb64u(o.challenge), rpId: o.rpId, userVerification: 'preferred', timeout: 120000 } });
    this.msg = '';
    return p
      .then(async (cred) => {
        const R = cred.response;
        const r = await this.api({
          op: 'login',
          resp: { id: cred.id, clientDataJSON: b64u(R.clientDataJSON), authenticatorData: b64u(R.authenticatorData), signature: b64u(R.signature), userHandle: R.userHandle ? b64u(R.userHandle) : '' },
        });
        if (r.error) throw new Error(r.error);
        this.token = r.token;
        this.name = r.name;
        this.state = 'signed';
        // signed in with a passkey held here (not a phone scanned from a computer)
        this.here = cred.authenticatorAttachment === 'platform';
        this.remember();
        await this.mergeIn(r.save, true);
        if (!this.choice) this.msg = 'Signed in: your progress is saved to your account.';
      })
      .catch((e) => {
        this.msg = why(e);
      })
      .finally(() => {
        this.prepare().then(() => this.refresh());
        this.refresh();
      });
  }

  // one more passkey for this account (a computer that cannot use the phone's passkeys)
  addPasskey() {
    const o = this.opts.add;
    if (!o || o.error || this.stale()) {
      this.msg = 'One moment, then tap again.';
      this.prepare().then(() => this.refresh());
      return;
    }
    this.opts.add = null;
    const p = navigator.credentials.create({
      publicKey: {
        challenge: unb64u(o.challenge),
        rp: o.rp,
        user: { id: unb64u(o.user.id), name: this.name, displayName: this.name },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -8 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'preferred' },
        excludeCredentials: (o.exclude || []).map((id) => ({ type: 'public-key', id: unb64u(id) })),
        attestation: 'none',
        timeout: 120000,
      },
    });
    this.msg = '';
    return p
      .then(async (cred) => {
        const r = await this.api({ op: 'create', resp: { id: cred.id, clientDataJSON: b64u(cred.response.clientDataJSON), attestationObject: b64u(cred.response.attestationObject) } });
        if (r.error) throw new Error(r.error);
        this.here = true;
        this.remember();
        this.msg = 'This device can now sign in on its own.';
      })
      .catch((e) => {
        this.msg = why(e);
      })
      .finally(() => {
        this.prepare().then(() => this.refresh());
        this.refresh();
      });
  }

  // the account's copy meets this device's: merged (nothing earned on either side is lost). On a
  // sign-in where both have progress, the player chooses: combine them, or take the account's
  async mergeIn(text, ask) {
    let theirs = null;
    try {
      theirs = text ? Save.sanitize(JSON.parse(text)) : null;
    } catch (e) { /* a broken copy counts as none */ }
    const local = this.app.save;
    if (!theirs) return this.push();
    const localHas = local.runs > 0 || local.seenIntro;
    if (ask && localHas && theirs.runs > 0 && Save.exportCode(local) !== Save.exportCode(theirs)) {
      this.choice = theirs;
      this.refresh();
      return;
    }
    this.adopt(localHas ? Save.merge(local, theirs) : theirs);
    return this.push();
  }

  resolve(combine) {
    const theirs = this.choice;
    this.choice = null;
    if (!theirs) return;
    Save.backup(); // this device's copy is kept aside either way
    this.adopt(combine ? Save.merge(this.app.save, theirs) : theirs);
    this.msg = combine ? 'Combined: everything from both is in your account.' : 'This device now plays your account\'s progress.';
    this.push().then(() => this.refresh());
    this.refresh();
  }

  adopt(s) {
    if (Save.exportCode(s) === Save.exportCode(this.app.save)) return;
    this.adopting = true;
    Save.adopt(s);
    this.adopting = false;
    this.app.onSaveReplaced?.();
  }

  async push() {
    if (!this.token) return;
    try {
      const r = await this.api({ op: 'store', token: this.token, save: JSON.stringify(this.app.save) });
      if (r.error === 'signed out') return this.lost();
      if (!r.error) this.lastSync = Date.now();
    } catch (e) { /* offline: the next save tries again */ }
  }

  // pull the account copy (another device may have played), merge, push the result
  async sync() {
    if (this.state !== 'signed' || this.busy || this.choice) return false;
    this.busy = true;
    try {
      const r = await this.api({ op: 'load', token: this.token });
      if (r.error) {
        if (r.error === 'signed out') this.lost();
        return false;
      }
      this.name = r.name;
      await this.mergeIn(r.save, false);
      return true;
    } catch (e) {
      return false;
    } finally {
      this.busy = false;
      this.refresh();
    }
  }

  // after every local save, sync a little later (many saves in a row become one request)
  schedule() {
    if (this.state !== 'signed' || this.adopting || this.choice) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.sync(), 6000);
  }

  async signOut() {
    const t = this.token;
    this.token = '';
    this.here = false;
    this.state = 'guest';
    this.choice = null;
    this.remember();
    this.msg = 'Signed out. This device keeps playing its own copy.';
    this.refresh();
    try {
      await this.api({ op: 'out', token: t });
    } catch (e) { /* offline: the session simply runs out */ }
    this.prepare().then(() => this.refresh());
  }

  async deleteAccount() {
    try {
      const r = await this.api({ op: 'delete', token: this.token });
      if (r.error && r.error !== 'signed out') throw new Error(r.error);
    } catch (e) {
      this.msg = why(e);
      this.refresh();
      return;
    }
    this.token = '';
    this.state = 'guest';
    this.remember();
    this.msg = 'Your account is deleted. This device keeps its own copy of your progress. (Remove the passkey in your device\'s passwords too.)';
    this.prepare().then(() => this.refresh());
    this.refresh();
  }
}
