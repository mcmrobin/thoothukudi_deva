// Keyboard input with action mapping (see CONFIG.KEYS).
// "pressed" edges survive until a fixed-timestep update consumes them,
// so fast taps are never lost on high-refresh displays.

const BLOCK_DEFAULT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
]);

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || el.isContentEditable;
}

export class Input {
  constructor(keymap) {
    this.keymap = keymap;
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.listeners = [];

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      if (BLOCK_DEFAULT.has(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(e.code);
        for (const fn of this.listeners) fn(e.code);
      }
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
      this.released.add(e.code);
    });
    window.addEventListener('blur', () => this.down.clear());
  }

  /** On-screen buttons press keys through these, exactly like the keyboard. */
  virtualDown(code) {
    if (!this.down.has(code)) { this.pressed.add(code); for (const fn of this.listeners) fn(code); }
    this.down.add(code);
  }
  virtualUp(code) { if (this.down.delete(code)) this.released.add(code); }

  /** Immediate (non-simulation) key hook — used for menus and toggles. */
  onKey(fn) { this.listeners.push(fn); }

  codes(action) { return this.keymap[action] || []; }
  isDown(action) { return this.codes(action).some((c) => this.down.has(c)); }
  wasPressed(action) { return this.codes(action).some((c) => this.pressed.has(c)); }
  wasReleased(action) { return this.codes(action).some((c) => this.released.has(c)); }
  matches(action, code) { return this.codes(action).includes(code); }

  axisX() { return (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0); }
  axisY() { return (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0); }

  /** Called after each fixed update step. */
  endStep() { this.pressed.clear(); this.released.clear(); }

  /** Programmatic presses (touch buttons, automated tests). */
  press(code) { this.pressed.add(code); this.down.add(code); }
  release(code) { this.down.delete(code); this.released.add(code); }
}
