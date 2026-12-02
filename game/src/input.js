// Keyboard and mouse input. Movement comes from WASD or the arrow keys, or from
// the mouse: the moth follows the pointer once it has moved. Space or a click
// dashes; Enter, Space or a click confirms on the title and game-over screens;
// P or Escape pauses; R restarts from game over.

export const ACTION_CONFIRM = 1;
export const ACTION_DASH = 2;
export const ACTION_PAUSE = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas) {
  const keys = new Set();
  const pointer = { x: 0, y: 0, active: false, movedAt: 0 };
  let queued = 0;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'enter') queued |= ACTION_CONFIRM | ACTION_DASH;
    if (key === 'p' || key === 'escape') queued |= ACTION_PAUSE;
    if (key === 'r') queued |= ACTION_RESTART;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.active = true;
    pointer.movedAt = performance.now();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.active = true;
    pointer.movedAt = performance.now();
    queued |= ACTION_CONFIRM | ACTION_DASH;
  });

  /** The direction the player wants to move, as a unit vector (or 0,0 when idle). */
  function moveVector(mothX, mothY) {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x !== 0 || y !== 0) {
      pointer.active = false;
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    }
    if (pointer.active) {
      const dx = pointer.x - mothX;
      const dy = pointer.y - mothY;
      const distance = Math.hypot(dx, dy);
      if (distance > 14) return { x: dx / distance, y: dy / distance };
    }
    return { x: 0, y: 0 };
  }

  /** Edge-triggered actions since the last call, as a bitmask. */
  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return { moveVector, takeActions };
}
