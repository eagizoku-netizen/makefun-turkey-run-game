// Keyboard and pointer input for Gobble Getaway. Held keys steer (down = hide/crouch);
// one-shot presses (jump, dash, start/restart, pause, mute) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost or counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;
export const ACTION_MUTE = 16;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let down = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (DOWN.has(event.code)) down = true;
    else if (JUMP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP | ACTION_CONFIRM;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    down = false;
  });
  // Mouse / touch: a click jumps (or starts / restarts); a click on the lower half also hides.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    if (event.clientY - rect.top > rect.height * 0.6) down = true;
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  });
  target.addEventListener('pointerup', () => {
    down = false;
  });

  return {
    /** True while the hide/crouch key (or the lower half of the screen) is held. */
    hiding() {
      return down;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
