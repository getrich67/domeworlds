// Game accounts with passkeys: you sign in with Face ID, Touch ID or your device PIN, or with a code
// sent to your email (a device without passkeys, or a lost one). No password. The stats worker keeps
// a chosen name, each passkey's public key, the save and, for email codes, a keyed hash of the address
// (never the address itself).
// The local save stays the source of truth: the account copy is merged into it (nothing earned on
// either side is lost), and it is never written over it without asking.
//
// One sign-in for the website and the game: the stats worker keeps the session in a cookie for
// .thelightworkers.co.uk (lw_s, which no page script can read) and a readable flag beside it (lw_in=1).
// Signing in or out on the website signs the game in or out too, and the other way round. A sign-in
// this game kept in localStorage (older builds) moves into the cookie once ("adopt"). Where cookies
// are blocked, or the worker is an older one, the game falls back to keeping its own token as before.
import * as Save from './save.js';
import { API } from './telemetry.js';

const KEY = 'dw.acct';
// someone is signed in on thelightworkers.co.uk (the readable half of the shared sign-in)
const cookieIn = () => {
  try {
    return /(?:^|;\s*)lw_in=1(?:;|$)/.test(document.cookie);
  } catch (e) {
    return false;
  }
};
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

// on the game's own site (or a local test); a browser without passkeys signs in with email codes
export function accountsAvailable() {
  const host = location.hostname;
  if (!API) return false;
  return host === 'play.thelightworkers.co.uk' || host === 'localhost';
}
const passkeys = () => !!(window.PublicKeyCredential && navigator.credentials);

// what went wrong with an email code, in words a player can use
function mailWhy(err, left) {
  if (err === 'email') return 'That email address does not look right.';
  if (err === 'wait') return 'A code was sent a moment ago. Check your inbox (and spam), or ask again in a minute.';
  if (err === 'busy') return 'Many codes asked for today. Try again later.';
  if (err === 'wrong') return left > 0 ? `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many tries. Ask for a new code.';
  if (err === 'expired') return 'That code has run out. Ask for a new one.';
  if (err === 'taken') return 'That email already belongs to another account.';
  if (err === 'full') return 'No new accounts right now. Try again later.';
  return 'The code could not be sent just now. Try again in a moment.';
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
    this.pk = passkeys(); // this browser can use passkeys (else: email codes only)
    this.mail = false; // the account has an email for sign-in codes
    this.mailTo = ''; // a code was sent here and waits to be typed
    this.mailLink = false; // ... to add the email to this account (not to sign in)
    this.mailOpen = false; // the email form is open
    let s = null;
    try {
      s = JSON.parse(get(KEY) || 'null');
    } catch (e) { /* none */ }
    this.token = (s && s.token) || '';
    this.name = (s && s.name) || '';
    // this device holds a passkey for the account (no need to add one); entries from before this
    // was noted were made on the device that holds the passkey
    this.here = !!s && s.here !== false;
    // how this game is signed in: 'cookie' (the shared sign-in), 'token' (its own, where cookies
    // cannot be used), or '' (not signed in)
    this.auth = '';
    this.state = this.token || cookieIn() ? 'checking' : 'guest'; // guest | checking | signed | error
    this.lastSync = 0;
    this.loadedAt = 0;
    // back on the game (another tab, another app): the website may have signed in or out meanwhile
    document.addEventListener('visibilitychange', () => !document.hidden && this.recheck());
    this.busy = false;
    this.timer = null;
    this.adopting = false;
    this.opts = {}; // challenges fetched before the tap: new, login, add
    this.msg = '';
    this.choice = null; // an account save waiting for "combine or use the account's"
    Save.onSave(() => this.schedule());
    // put away (another app, the screen off, the tab closing): progress waiting for the account goes now
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
        this.sync();
      }
    });
  }

  // every call carries the shared cookie; a token goes in the body only where the game keeps its own
  // (cookies blocked) or to adopt an old one. An older worker refuses credentialed calls (CORS): then
  // the call is made the old way, with the token, so nothing breaks while the two are updated.
  async api(body) {
    const b = { ...body };
    if (!b.token) delete b.token;
    const send = (cred) => fetch(API + '/acct', { method: 'POST', body: JSON.stringify(b), headers: { 'Content-Type': 'text/plain' }, cache: 'no-store', credentials: cred ? 'include' : 'same-origin' });
    let r;
    try {
      r = await send(true);
    } catch (e) {
      if (!b.token) throw e;
      r = await send(false);
    }
    return r.json();
  }

  remember() {
    // (with the shared cookie no token is kept here: the cookie is the sign-in)
    put(KEY, this.auth || this.token ? JSON.stringify({ token: this.auth === 'token' ? this.token : '', name: this.name, here: this.here, cookie: this.auth === 'cookie' }) : null);
    this.takeName();
  }

  // Signed in, the account's name is the player's name everywhere in the game. It used to be copied
  // into the save only when the save had none, so a rename on the website (or on another device)
  // left the old name on the Daily card and in the save; the boards already used the account's.
  takeName() {
    const S = this.app.save;
    if (this.state === 'signed' && S && this.name && this.name !== 'Lightworker' && S.nick !== this.name) S.nick = this.name;
  }

  // after a sign-in (or an adopt): the shared cookie if the browser keeps it, else a token of our own
  settle(token) {
    if (cookieIn()) {
      this.auth = 'cookie';
      this.token = '';
    } else {
      this.auth = 'token';
      this.token = token || this.token;
    }
    this.state = 'signed';
    this.loadedAt = Date.now();
  }

  refresh() {
    this.app.ui.refreshAccount?.();
    // (the games' link follows the account: read once signed in, cleared when signed out; never while
    // the player is still choosing between this device's progress and the account's)
    if (this.app.games && !this.choice && this.state !== this.linkState) {
      this.linkState = this.state;
      this.app.games.pull();
    }
  }

  // a new name for the account: on the boards (every place already there too) and on the website
  async rename(name) {
    if (this.state !== 'signed') return null;
    try {
      const r = await this.api({ op: 'rename', token: this.token, name });
      if (r && r.name) {
        this.name = r.name;
      if (r.p) this.handle = r.p;
        this.remember();
        this.refresh();
      }
      return r;
    } catch (e) {
      return null;
    }
  }

  // On boot: a sign-in this game kept itself moves into the shared cookie once (adopt); else, if the
  // website says someone is signed in here, load that account; else the player is signed out.
  async init() {
    try {
      if (this.token) {
        const r = await this.api({ op: 'adopt', token: this.token });
        if (r.error === 'signed out') {
          this.token = '';
          if (!cookieIn()) return this.lost();
          return await this.loadCookie();
        }
        if (r.error) {
          // an older worker (no adopt yet): keep signing in the old way, with our token
          const o = await this.api({ op: 'load', token: this.token });
          if (o.error) return this.lost();
          this.auth = 'token';
          this.state = 'signed';
          this.loadedAt = Date.now();
          this.name = o.name;
          this.mail = !!o.mail;
          this.remember();
          await this.mergeIn(o.save, false);
          return;
        }
        this.settle(this.token);
        this.name = r.name;
      if (r.p) this.handle = r.p;
        this.mail = !!r.mail;
        this.remember();
        await this.mergeIn(r.save, false);
      } else if (cookieIn()) await this.loadCookie();
    } catch (e) {
      this.state = 'error';
    } finally {
      this.refresh();
    }
  }

  // the account the shared cookie holds (signed in on the website, or by this game)
  async loadCookie() {
    const r = await this.api({ op: 'load' });
    if (r.error) return this.lost();
    this.settle('');
    this.name = r.name;
      if (r.p) this.handle = r.p;
    this.mail = !!r.mail;
    this.remember();
    await this.mergeIn(r.save, false);
    this.refresh();
  }

  // back on the game: signed in or out on the website meanwhile, or simply time to catch up
  async recheck() {
    if (this.busy || this.choice || this.state === 'checking') return;
    const inn = cookieIn();
    if (this.auth !== 'token') {
      if (inn && this.state !== 'signed') {
        try {
          await this.loadCookie();
        } catch (e) { /* offline: next time */ }
        return;
      }
      if (!inn && this.state === 'signed') {
        this.lost();
        this.msg = 'Signed out on thelightworkers.co.uk. This device keeps playing its own copy.';
        this.refresh();
        return;
      }
    }
    if (this.state === 'signed' && Date.now() - this.loadedAt > 30000) this.sync();
  }

  // the session ended on the server (signed out elsewhere, or the account was deleted)
  lost() {
    this.token = '';
    this.auth = '';
    this.mail = false;
    this.mailReset();
    this.state = 'guest';
    this.remember();
    this.refresh();
  }

  // iPhone allows a passkey only straight from a tap, so the challenges are fetched before it
  async prepare() {
    if (!this.pk) return;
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
        this.settle(r.token);
        this.name = r.name;
      if (r.p) this.handle = r.p;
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
        this.settle(r.token);
        this.name = r.name;
      if (r.p) this.handle = r.p;
        this.mail = !!r.mail;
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

  // Sign-in codes by email, step 1: a code goes to the address. Signed in, the code adds the email to
  // this account (link); signed out, it signs in to the email's account, or makes one with this name.
  async mailCode(email, name) {
    const link = this.state === 'signed';
    this.msg = '';
    this.mailSending = true;
    this.refresh();
    try {
      const r = await this.api({ op: 'mail', email, name: name || '', link, token: link ? this.token : '' });
      if (r && r.sent) {
        this.mailTo = String(email).trim();
        this.mailLink = link;
      } else this.msg = mailWhy(r && r.error);
    } catch (e) {
      this.msg = why(e);
    }
    this.mailSending = false;
    this.refresh();
  }

  // step 2: the code typed in
  async mailIn(code) {
    this.msg = '';
    this.mailSending = true;
    this.refresh();
    try {
      const link = this.mailLink;
      const r = await this.api({ op: 'code', email: this.mailTo, code, link, token: link ? this.token : '' });
      if (!r || r.error) {
        if (r && (r.error === 'expired' || (r.error === 'wrong' && !(r.left > 0)))) this.mailTo = '';
        this.msg = mailWhy(r && r.error, r && r.left);
      } else if (link) {
        this.mail = true;
        this.mailTo = '';
        this.mailOpen = false;
        this.msg = 'Email added: you can now sign in with a code sent to it, on any device.';
      } else {
        this.settle(r.token);
        this.name = r.name;
      if (r.p) this.handle = r.p;
        this.mail = true;
        this.here = false; // (signed in without a passkey: this device may add one)
        this.mailTo = '';
        this.mailOpen = false;
        this.remember();
        if (r.made) {
          this.app.save.nick = this.app.save.nick || r.name;
          await this.push(); // this device's progress becomes the account's
          this.msg = 'Your account is ready: your progress is saved to it.';
        } else {
          await this.mergeIn(r.save, true);
          if (!this.choice) this.msg = 'Signed in: your progress is saved to your account.';
        }
        this.prepare().then(() => this.refresh());
      }
    } catch (e) {
      this.msg = why(e);
    }
    this.mailSending = false;
    this.refresh();
  }

  mailReset() {
    this.mailTo = '';
    this.mailLink = false;
    this.mailOpen = false;
    this.mailSending = false;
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
    this.takeName(); // (a merged copy keeps this device's old name first: the account's wins)
    this.app.onSaveReplaced?.();
  }

  async push() {
    if (this.state !== 'signed') return;
    try {
      const r = await this.api({ op: 'store', token: this.token, save: JSON.stringify(this.app.save) });
      if (r.error === 'signed out') return this.lost();
      if (!r.error) {
        this.lastSync = Date.now();
        this.app.ui.noteSaved?.('cloud');
      }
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
      if (r.p) this.handle = r.p;
      this.mail = !!r.mail;
      this.loadedAt = Date.now();
      this.takeName(); // (renamed on the website since: the new name shows here at the next sync)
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
    this.timer = setTimeout(() => {
      this.timer = null;
      this.sync();
    }, 6000);
  }

  async signOut() {
    const t = this.token;
    this.token = '';
    this.auth = '';
    this.here = false;
    this.mail = false;
    this.mailReset();
    this.state = 'guest';
    this.choice = null;
    this.remember();
    // (with the shared sign-in this signs the website out too: it is the same cookie)
    this.msg = 'Signed out of the game and thelightworkers.co.uk. This device keeps playing its own copy.';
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
    this.auth = '';
    this.mail = false;
    this.mailReset();
    this.state = 'guest';
    this.remember();
    this.msg = 'Your account is deleted. This device keeps its own copy of your progress. (Remove the passkey in your device\'s passwords too.)';
    this.prepare().then(() => this.refresh());
    this.refresh();
  }
}
