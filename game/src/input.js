// Keyboard + mouse input. P1 left side, P2 right side, shared keyboard.
export const keys = Object.create(null);
export const pressed = Object.create(null); // edge-triggered, consumed by game loop
export const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

const GAME_KEYS = [
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ',
  'a', 'd', 'w', 's', 'f', 'g', 'h', 'p',
  ',', '.', '/', 'Enter', 'Escape',
];

export function setupInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (GAME_KEYS.includes(e.key) || GAME_KEYS.includes(k)) e.preventDefault();
    if (!keys[k]) pressed[k] = true;
    keys[k] = true;
    if (e.key === 'Enter') pressed['enter'] = true;
    if (e.key === 'Escape') pressed['escape'] = true;
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[k] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.clicked = true;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });
}

export function consumePressed(k) {
  if (pressed[k]) { pressed[k] = false; return true; }
  return false;
}

export function clearPressed() {
  for (const k of Object.keys(pressed)) pressed[k] = false;
}

export function consumeClick() {
  if (mouse.clicked) { mouse.clicked = false; return { x: mouse.clickX, y: mouse.clickY }; }
  return null;
}

// P1 controls: A/D move, W jump, S block/crouch, F jab, G heavy, H special.
// P2 controls: arrows move/jump/block, , jab, . heavy, / special.
export function readFighterInput(side) {
  if (side === 1) {
    return {
      left: !!keys['a'], right: !!keys['d'],
      jump: consumePressed('w'), block: !!keys['s'],
      jab: consumePressed('f'), heavy: consumePressed('g'),
      special: consumePressed('h'),
      kick: !!keys['s'] && consumePressed('g'),
      dashLeft: consumePressed('q'), dashRight: consumePressed('e'),
    };
  }
  return {
    left: !!keys['ArrowLeft'], right: !!keys['ArrowRight'],
    jump: consumePressed('ArrowUp'), block: !!keys['ArrowDown'],
    jab: consumePressed(','), heavy: consumePressed('.'),
    special: consumePressed('/'),
    kick: !!keys['ArrowDown'] && consumePressed('.'),
    dashLeft: false, dashRight: false,
  };
}
