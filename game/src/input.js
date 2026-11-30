// Emberfall Vale — keyboard and mouse input. WASD/arrows walk, mouse click
// gathers or swings the hatchet, E interacts, 1-4 eat/use, C opens crafting,
// Space dodges, P pauses. Touch: drag to walk, tap to gather.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_CRAFT = 'craft';
export const ACTION_EAT = 'eat';
export const ACTION_DODGE = 'dodge';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseClicked = false;
  let touchX = null;
  let touchY = null;

  function keyOf(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }
  window.addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyOf(e)));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 1280;
    mouseY = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouseDown = true;
    mouseClicked = true;
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 1280;
    mouseY = ((e.clientY - r.top) / r.height) * 720;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    touchX = ((t.clientX - r.left) / r.width) * 1280;
    touchY = ((t.clientY - r.top) / r.height) * 720;
    mouseClicked = true;
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    touchX = ((t.clientX - r.left) / r.width) * 1280;
    touchY = ((t.clientY - r.top) / r.height) * 720;
  }, { passive: false });
  canvas.addEventListener('touchend', () => { touchX = null; touchY = null; });

  return {
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (touchX !== null) {
        x = (touchX - 640) / 220;
        y = (touchY - 360) / 220;
        const len = Math.hypot(x, y);
        if (len > 1) { x /= len; y /= len; }
      }
      return { x, y };
    },
    wasPressed(action) {
      const map = {
        confirm: ['Enter', ' '],
        pause: ['p', 'P', 'Escape'],
        craft: ['c', 'C'],
        eat: ['e', 'E'],
        dodge: ['Shift'],
      };
      return (map[action] || []).some((k) => pressed.has(k));
    },
    digitPressed() {
      for (const d of ['1', '2', '3', '4']) if (pressed.has(d)) return Number(d);
      return 0;
    },
    mouse() { return { x: mouseX, y: mouseY, down: mouseDown, clicked: mouseClicked }; },
    endFrame() { pressed.clear(); mouseClicked = false; },
  };
}
