// Keyboard, mouse and touch input in one place. The world never reads the DOM:
// it gets a movement vector each step plus edge-triggered actions (dash, confirm,
// pause, mute), which main.js drains once per frame.
//
// Movement priority: held keys win; otherwise holding the mouse button (or one
// finger on a touch screen) steers the ship toward the pointer.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;

const KEY_DIRECTIONS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let dashQueued = false;
  let pointer = null; // { x, y } in logical field coordinates, while steering
  let pointerDown = false;
  let lastPointerMove = 0;

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return {
      x: (clientX - rect.left - ox) / scale,
      y: (clientY - rect.top - oy) / scale,
    };
  }

  function onKeyDown(event) {
    if (event.code in KEY_DIRECTIONS) {
      held.add(event.code);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      dashQueued = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'KeyR') {
      queued |= ACTION_CONFIRM;
      if (event.code === 'Enter') event.preventDefault();
      return;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      queued |= ACTION_PAUSE;
      return;
    }
    if (event.code === 'KeyM') queued |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    pointer = toField(event.clientX, event.clientY);
    pointerDown = true;
    lastPointerMove = performance.now();
    // A click is also a dash when the game is running; main.js decides by screen.
    dashQueued = true;
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (!pointerDown) return;
    pointer = toField(event.clientX, event.clientY);
    lastPointerMove = performance.now();
  }

  function onPointerUp() {
    pointerDown = false;
    pointer = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  /** The movement vector for this step, normalised, in field coordinates. */
  function direction(player) {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const d = KEY_DIRECTIONS[code];
      if (d) {
        x += d[0];
        y += d[1];
      }
    }
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    }
    if (pointerDown && pointer && player) {
      const dx = pointer.x - player.x;
      const dy = pointer.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) return { x: dx / dist, y: dy / dist };
    }
    return { x: 0, y: 0 };
  }

  /** Drain the queued edge actions (confirm / pause / mute) once per frame. */
  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  /** True once if dash was pressed since the last call. */
  function takeDash() {
    const pressed = dashQueued;
    dashQueued = false;
    return pressed;
  }

  /** Forget a click-dash that happened on a menu screen, so it does not fire in play. */
  function clearDash() {
    dashQueued = false;
  }

  return { direction, takeActions, takeDash, clearDash };
}
