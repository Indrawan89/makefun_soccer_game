// Keyboard and mouse: the controlled player moves with WASD or the arrow keys, Space
// shoots, X passes, Shift sprints, Enter starts the match and R restarts it after the
// final whistle. A mouse click on the pitch shoots toward the clicked spot. The game
// reads this state once per frame; one-shot actions are consumed by takeActions().

export const ACTION_CONFIRM = 1;
export const ACTION_SHOOT = 2;
export const ACTION_PASS = 4;
export const ACTION_RESTART = 8;
export const ACTION_PAUSE = 16;

const KEY_DIRECTION = {
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let click = null;
  let clickFresh = false;

  function onKeyDown(event) {
    if (event.code === 'Enter' || event.code === 'Space') {
      queued |= ACTION_CONFIRM;
      if (event.code === 'Space') queued |= ACTION_SHOOT;
      event.preventDefault();
    } else if (event.code === 'KeyX') {
      queued |= ACTION_PASS;
    } else if (event.code === 'KeyR') {
      queued |= ACTION_RESTART;
    } else if (event.code === 'KeyP') {
      queued |= ACTION_PAUSE;
    }
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    click = { x, y };
    clickFresh = true;
    queued |= ACTION_SHOOT;
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  /** The movement direction right now, normalised, or [0, 0] when idle. */
  function direction() {
    let dx = 0;
    let dy = 0;
    for (const code of held) {
      const step = KEY_DIRECTION[code];
      if (step) {
        dx += step[0];
        dy += step[1];
      }
    }
    if (dx === 0 && dy === 0) return [0, 0];
    const length = Math.hypot(dx, dy);
    return [dx / length, dy / length];
  }

  function sprinting() {
    return held.has('ShiftLeft') || held.has('ShiftRight');
  }

  /** One-shot actions since the last call, then cleared. */
  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  /** The latest pitch point the player clicked, and whether it is new. */
  function takeClick() {
    const point = click;
    const fresh = clickFresh;
    clickFresh = false;
    return { point, fresh };
  }

  return { direction, sprinting, takeActions, takeClick };
}
