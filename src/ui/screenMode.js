// ─────────────────────────────────────────────────────────────────────────────
//  screenMode.js — fill the window, go fullscreen on the first tap or key
//  (browsers only allow it after a user gesture), lock phones to landscape where
//  the browser allows it, and pause behind a "rotate" prompt in portrait.
// ─────────────────────────────────────────────────────────────────────────────
const doc = document, root = doc.documentElement;
const isTouch = () => matchMedia('(pointer: coarse)').matches;
const isPortrait = () => matchMedia('(orientation: portrait)').matches;

export function isFullscreen() { return !!(doc.fullscreenElement || doc.webkitFullscreenElement); }

export async function enterFullscreen() {
  if (isFullscreen()) return;
  try {
    if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
  } catch { /* refused (iPhone Safari, iframes): the page still fills the window */ }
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
  let asked = false;
  const first = (e) => {
    if (asked) return;
    if (e.type === 'keydown' && (e.target && /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))) return;
    asked = true;
    enterFullscreen();
  };
  window.addEventListener('pointerdown', first, true);
  window.addEventListener('keydown', first, true);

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
