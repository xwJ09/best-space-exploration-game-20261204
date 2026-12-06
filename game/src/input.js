// MERIDIAN SALT — input.
// Keyboard (WASD / arrows to drive, E or Space to scan, Enter to start,
// R to restart) plus mouse click-to-drive: clicking the map sets a waypoint
// the rover steers toward. One object, read by the game loop each frame.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    waypoint: null, // {x, y} in world coordinates, or null
    clicked: false, // true on the frame a click lands
    pressedEnter: false,
    pressedR: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyE: 'scan', Space: 'scan',
    Enter: 'enter',
    KeyR: 'restart',
  };

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (action === 'enter' && !keys.has('enter')) input.pressedEnter = true;
    if (action === 'restart' && !keys.has('restart')) input.pressedR = true;
    keys.add(action);
    if (action === 'scan' || action === 'up' || action === 'down') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.clicked = true;
  });

  return input;
}

// Drive vector from keys: {x, y} each in -1..1, or null when idle.
export function driveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x === 0 && y === 0) return null;
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}
