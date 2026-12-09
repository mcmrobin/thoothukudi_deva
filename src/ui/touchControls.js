// ─────────────────────────────────────────────────────────────────────────────
//  touchControls.js — on-screen buttons for phones and tablets. Each button holds
//  a key down while a finger is on it, through Input.virtualDown/Up, so the game
//  logic is the same as with a keyboard. Several fingers at once are fine.
//  Shown only when the device's main pointer is touch (body.touch, see style.css).
// ─────────────────────────────────────────────────────────────────────────────
const LAYOUT = [
  // [id, label, key code, cluster]
  ['up', '▲', 'ArrowUp', 'pad'],
  ['left', '◀', 'ArrowLeft', 'pad'],
  ['right', '▶', 'ArrowRight', 'pad'],
  ['down', '▼', 'ArrowDown', 'pad'],
  ['jet', 'JET', 'ShiftLeft', 'act'],
  ['soda', 'SODA', 'KeyZ', 'act'],
  ['punch', 'PUNCH', 'KeyX', 'act'],
  ['jump', 'JUMP', 'Space', 'act'],
  ['pause', 'II', 'KeyP', 'top'],
];

export function initTouchControls(input, { isBlocked = () => false } = {}) {
  const root = document.createElement('div');
  root.id = 'touch';
  root.setAttribute('aria-hidden', 'true');
  const groups = {};
  for (const name of ['pad', 'act', 'top']) {
    groups[name] = document.createElement('div');
    groups[name].className = `tc-${name}`;
    root.appendChild(groups[name]);
  }
  for (const [id, label, code, group] of LAYOUT) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `tc tc-${id}`; b.textContent = label;
    const fingers = new Set();
    const press = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (isBlocked()) return;
      fingers.add(e.pointerId);
      try { b.setPointerCapture(e.pointerId); } catch { /* old browsers */ }
      b.classList.add('on');
      input.virtualDown(code);
    };
    const lift = (e) => {
      if (!fingers.delete(e.pointerId) || fingers.size) return;
      b.classList.remove('on');
      input.virtualUp(code);
    };
    b.addEventListener('pointerdown', press);
    b.addEventListener('pointerup', lift);
    b.addEventListener('pointercancel', lift);
    b.addEventListener('lostpointercapture', lift);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    groups[group].appendChild(b);
  }
  document.body.appendChild(root);
  return root;
}
