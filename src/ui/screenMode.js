// ─────────────────────────────────────────────────────────────────────────────
//  screenMode.js — fill the window, go fullscreen on the first tap or key
//  (browsers only allow it after a user gesture), lock phones to landscape where
//  the browser allows it, and pause behind a "rotate" prompt in portrait.
// ─────────────────────────────────────────────────────────────────────────────
const doc = document, root = doc.documentElement;
const isTouch = () => matchMedia('(pointer: coarse)').matches;
const isPortrait = () => matchMedia('(orientation: portrait)').matches;

export function isFullscreen() { return !!(doc.fullscreenElement || doc.webkitFullscreenElement); }

let pending = false;
export async function enterFullscreen() {
  if (isFullscreen() || pending) return;
  pending = true;
  setTimeout(() => { pending = false; }, 400); // one tap fires pointerup, touchend and click
  try {
    if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
    else return;
  } catch (e) { console.info('[screen] fullscreen refused:', e && e.message); return; } // iPhone Safari, iframes
  try { if (screen.orientation && screen.orientation.lock && isTouch()) await screen.orientation.lock('landscape'); } catch { /* not supported */ }
}

export function exitFullscreen() {
  if (!isFullscreen()) return;
  (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
}

export function toggleFullscreen() { return isFullscreen() ? exitFullscreen() : enterFullscreen(); }

/**
 * @param {object} o
 * @param {() => void} o.onFit       re-run layout
 * @param {() => void} o.onPortrait  called when a phone turns to portrait (pause the game)
 */
export function initScreenMode({ onFit, onPortrait }) {
  // Browsers only allow fullscreen from a "user activation" event. For touch that is
  // pointerup / touchend / click, NOT pointerdown, so we try on all of them and keep
  // trying until it works. On a PC, once the player leaves fullscreen (Esc, F) we stop
  // asking; on phones every tap brings it back, as a game should.
  let entered = false;
  const tryFull = (e) => {
    if (isFullscreen()) return;
    if (entered && !isTouch()) return;
    if (e.type === 'keydown' && (e.target && /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))) return;
    if (e.type === 'keydown' && /^Key(F)$/.test(e.code)) return; // F toggles by itself
    enterFullscreen();
  };
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, tryFull, true);
  doc.addEventListener('fullscreenchange', () => { if (isFullscreen()) entered = true; });
  doc.addEventListener('webkitfullscreenchange', () => { if (isFullscreen()) entered = true; });

  const sync = () => {
    const full = isFullscreen() || isTouch();
    doc.body.classList.toggle('full', full);
    doc.body.classList.toggle('touch', isTouch());
    onFit();
  };
  doc.addEventListener('fullscreenchange', sync);
  doc.addEventListener('webkitfullscreenchange', sync);
  window.addEventListener('resize', sync);
  matchMedia('(orientation: portrait)').addEventListener('change', () => {
    sync();
    if (isTouch() && isPortrait()) onPortrait();
  });
  sync();
}
