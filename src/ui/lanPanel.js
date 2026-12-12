// ─────────────────────────────────────────────────────────────────────────────
//  lanPanel.js — the 2-player LAN screens (DOM, over the game screen), the same
//  flow as Sadugudu: the host shows an invite QR code, the guest scans it (or opens
//  the link) and shows a reply QR code, the host scans that, and they are linked.
//  Tabs of one browser on the same device find each other by themselves.
// ─────────────────────────────────────────────────────────────────────────────
import { createInvite, answerInvite, LOCAL_BUS } from '../net/peer.js';
import { findCode } from '../net/compactSdp.js';
import { qrImage, scanQr } from '../net/qr.js';

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}
const btn = (label, fn, cls = '') => el('button', { type: 'button', class: `btn lan-btn ${cls}`, onclick: (e) => { e.stopPropagation(); fn(); } }, label);

export class LanPanel {
  /**
   * hooks: onHostLinked(link)  host: a guest is connected
   *        onGuestLinked(link) guest: connected to a host
   *        onStart()           host pressed START
   *        onClose()           panel closed without a game
   */
  constructor(screenEl, hooks) {
    this.hooks = hooks;
    this.root = el('div', { id: 'lan-root' });
    screenEl.appendChild(this.root);
    this.invite = null; this.scan = null; this.bus = null; this.linked = false;
    for (const ev of ['pointerup', 'pointerdown', 'click']) this.root.addEventListener(ev, (e) => e.stopPropagation());
  }

  get isOpen() { return this.root.classList.contains('show'); }

  show(...nodes) { this.root.replaceChildren(el('div', { class: 'modal lan' }, ...nodes)); this.root.classList.add('show'); }

  hide() { this.stopTemp(); this.root.classList.remove('show'); this.root.replaceChildren(); }

  /** Close the panel and drop anything half made (invites, camera, same-device search). */
  close() { this.hide(); this.hooks.onClose(); }

  stopTemp() {
    this.scan?.stop(); this.scan = null;
    if (this.bus) { this.bus.close(); this.bus = null; }
    if (this.invite && !this.linked) this.invite.cancel();
    this.invite = null;
  }

  head(title) { return el('div', { class: 'modal-head' }, el('span', {}, title), btn('X', () => this.close(), 'close small')); }

  /** First screen: be Deva (host) or Samuel (guest). */
  choose() {
    this.linked = false;
    this.show(this.head('2 PLAYERS · LAN'),
      el('div', { class: 'modal-body' },
        el('p', {}, 'Two players on the same Wi-Fi, one on each device. Deva\'s device hosts; Samuel joins.'),
        el('div', { class: 'lan-pick' },
          btn('HOST · I AM DEVA', () => this.host(), 'big'),
          btn('JOIN · I AM SAMUEL', () => this.join(), 'big samuel')),
        el('p', { class: 'dim' }, 'If one of you falls, he comes back beside his friend instead of at the start of the stage.')));
  }

  // ── host ────────────────────────────────────────────────────────────────
  async host() {
    this.stopTemp();
    const status = el('p', { class: 'status' }, 'Making an invite…');
    const body = el('div', { class: 'modal-body' }, status);
    this.show(this.head('HOST · DEVA'), body);
    this.openHostBus();
    let inv;
    try { inv = await createInvite(); } catch (e) { status.textContent = String(e.message || e); return; }
    if (!this.isOpen) { inv.cancel(); return; }
    this.useInvite(inv);
    const link = `${location.origin}${location.pathname}#j=${inv.code}`;
    const replyBox = el('input', { class: 'code', placeholder: 'paste Samuel\'s reply code', spellcheck: 'false', autocomplete: 'off' });
    const scanHost = el('div', { class: 'scanhost' });
    const accept = async (text) => {
      const code = findCode(text);
      if (!code) { status.textContent = 'That does not look like a reply code.'; return; }
      try { await inv.accept(code); status.textContent = 'Connecting…'; } catch (e) { status.textContent = String(e.message || e); }
    };
    body.replaceChildren(
      el('div', { class: 'lan-grid' },
        el('div', { class: 'qrwrap' }, qrImage(link, 132)),
        el('div', { class: 'steps' },
          el('p', {}, el('b', {}, '1.'), ' Samuel scans this with his phone camera, or opens the link.'),
          el('div', { class: 'row' },
            btn('COPY LINK', async () => { try { await navigator.clipboard.writeText(link); status.textContent = 'Link copied.'; } catch { prompt('Copy this link', link); } }, 'small'),
            navigator.share ? btn('SHARE', () => navigator.share({ title: 'Thoothukudi Deva', text: 'Play Samuel in my game (same Wi-Fi):', url: link }).catch(() => {}), 'small') : null),
          el('p', {}, el('b', {}, '2.'), ' His screen shows a reply. Scan it here:'),
          el('div', { class: 'row' },
            btn('SCAN REPLY', async () => {
              status.textContent = 'Point the camera at his reply QR…';
              const s = scanQr(scanHost); this.scan = s;
              try { await accept(await s.promise); } catch (e) { if (e.message !== 'cancelled') status.textContent = String(e.message || e); }
            }, 'small'),
            replyBox, btn('OK', () => accept(replyBox.value), 'small')),
          el('p', { class: 'dim' }, 'Another tab of this browser on its JOIN screen connects by itself.'),
          status)),
      scanHost);
    status.textContent = 'Waiting for Samuel…';
  }

  useInvite(inv) {
    if (this.invite && this.invite !== inv && !this.linked) this.invite.cancel();
    this.invite = inv;
    inv.link.onopen = () => this.linkUp(inv);
  }

  /** Host: the first invite whose link opens wins; the rest are dropped. */
  linkUp(inv) {
    if (this.linked) { inv.link.close(); return; }
    this.linked = true; this.scan?.stop();
    if (this.invite && this.invite !== inv) this.invite.cancel();
    this.invite = inv;
    if (this.bus) { this.bus.close(); this.bus = null; }
    this.hooks.onHostLinked(inv.link);
    this.hostReady();
  }

  /** Host: Samuel is connected. */
  hostReady() {
    this.show(this.head('HOST · DEVA'),
      el('div', { class: 'modal-body' },
        el('p', { class: 'big-ok' }, 'SAMUEL IS CONNECTED!'),
        el('p', {}, 'Press START when you are both ready.'),
        el('div', { class: 'row' }, btn('▶ START', () => { this.hide(); this.hooks.onStart(); }, 'big'))));
  }

  // Same-device pairing: JOIN tabs say "seek", the host tab answers with an invite.
  openHostBus() {
    if (!('BroadcastChannel' in window)) return;
    const bus = new BroadcastChannel(LOCAL_BUS);
    this.bus = bus;
    const pending = new Map();
    bus.onmessage = async (e) => {
      const m = e.data || {};
      if (m.t === 'seek' && !this.linked && !pending.has(m.id)) {
        let inv;
        try { inv = await createInvite(); } catch { return; }
        if (this.linked || this.bus !== bus) { inv.cancel(); return; }
        pending.set(m.id, inv);
        inv.link.onopen = () => this.linkUp(inv);
        bus.postMessage({ t: 'offer', to: m.id, code: inv.code });
        setTimeout(() => { if (pending.get(m.id) === inv) { pending.delete(m.id); if (!inv.link.open) inv.cancel(); } }, 15000);
      }
      if (m.t === 'answer') {
        const inv = pending.get(m.id);
        if (inv) { pending.delete(m.id); try { await inv.accept(m.code); } catch { /* stale */ } }
      }
    };
  }

  // ── guest ───────────────────────────────────────────────────────────────
  join(code = null, err = '') {
    this.stopTemp();
    if (code) return this.joinWithCode(code);
    const box = el('input', { class: 'code', placeholder: 'paste the invite link or code', spellcheck: 'false', autocomplete: 'off' });
    const status = el('p', { class: 'status' }, err);
    const scanHost = el('div', { class: 'scanhost' });
    this.show(this.head('JOIN · SAMUEL'),
      el('div', { class: 'modal-body' },
        el('p', {}, el('b', {}, 'Phone: '), 'scan Deva\'s QR code with your camera app. It opens the game and joins.'),
        el('div', { class: 'row' }, box, btn('JOIN', () => { const c = findCode(box.value); if (c) this.joinWithCode(c); else status.textContent = 'No invite code found in that text.'; })),
        el('div', { class: 'row' }, btn('SCAN INVITE WITH CAMERA', async () => {
          const s = scanQr(scanHost); this.scan = s;
          try { const t = await s.promise; const c = findCode(t); if (c) this.joinWithCode(c); else status.textContent = 'That QR is not a Thoothukudi Deva invite.'; } catch (e) { if (e.message !== 'cancelled') status.textContent = String(e.message || e); }
        }, 'small')),
        scanHost,
        el('p', { class: 'dim' }, 'Deva hosting in another tab of this browser? This tab finds him by itself.'),
        status));
    this.seekLocalHost(status);
  }

  seekLocalHost(status) {
    if (!('BroadcastChannel' in window)) return;
    const bus = new BroadcastChannel(LOCAL_BUS);
    this.bus = bus;
    const id = Math.random().toString(36).slice(2);
    let busy = false;
    bus.onmessage = async (e) => {
      const m = e.data || {};
      if (m.t !== 'offer' || m.to !== id || busy) return;
      busy = true;
      status.textContent = 'Found Deva on this device. Connecting…';
      try {
        const res = await answerInvite(m.code);
        this.wireGuest(res.link);
        bus.postMessage({ t: 'answer', id, code: res.code });
      } catch (err) { status.textContent = String(err.message || err); busy = false; }
    };
    const ping = () => { if (this.bus === bus && !busy) bus.postMessage({ t: 'seek', id }); };
    ping();
    const iv = setInterval(() => { if (this.bus !== bus) clearInterval(iv); else ping(); }, 2500);
  }

  async joinWithCode(code) {
    const status = el('p', { class: 'status' }, 'Preparing your reply…');
    const holder = el('div', {});
    this.show(this.head('JOIN · SAMUEL'), el('div', { class: 'modal-body' }, holder, status));
    let res;
    try { res = await answerInvite(code); } catch (e) { status.textContent = String(e.message || e); return; }
    this.wireGuest(res.link);
    holder.replaceChildren(el('div', { class: 'lan-grid' },
      el('div', { class: 'qrwrap' }, qrImage(res.code, 132)),
      el('div', { class: 'steps' },
        el('p', {}, 'Show this to Deva. He taps ', el('b', {}, 'SCAN REPLY'), ' and points his camera here.'),
        el('p', { class: 'dim' }, 'No camera? Send him this code:'),
        el('textarea', { class: 'code', readonly: true, rows: 3, onclick: (e) => e.target.select() }, res.code),
        el('div', { class: 'row' },
          btn('COPY CODE', async () => { try { await navigator.clipboard.writeText(res.code); status.textContent = 'Code copied.'; } catch { /* select instead */ } }, 'small'),
          navigator.share ? btn('SHARE', () => navigator.share({ text: res.code }).catch(() => {}), 'small') : null))));
    status.textContent = 'Waiting for Deva…';
  }

  wireGuest(link) {
    link.onopen = () => {
      if (this.linked) return;
      this.linked = true;
      this.hide();
      this.hooks.onGuestLinked(link);
    };
  }

  /** iPhone/iPad: Safari has no install prompt, only Add to Home Screen. */
  iosInstall() {
    this.show(this.head('INSTALL THE GAME'),
      el('div', { class: 'modal-body' },
        el('p', {}, '1. Tap ', el('b', {}, 'Share ⇧'), ' in the browser bar.'),
        el('p', {}, '2. Choose ', el('b', {}, 'Add to Home Screen'), '.'),
        el('p', { class: 'dim' }, 'Open it from your home screen: it plays full screen.'),
        btn('OK', () => this.close())));
  }
}
