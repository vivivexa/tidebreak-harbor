// Keyboard and mouse input for the harbor: WASD or arrows sail the boat, the
// mouse aims the water cannon, Shift, Space or right-click spends a gust dash.
export function createInputState(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 900,
    mouseY: 300,
    firing: false,
    dashQueued: false,
    startQueued: false,
    pauseQueued: false,
    restartQueued: false,
    muteQueued: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    input.keys.add(key);
    if (key === 'shift' || key === ' ') input.dashQueued = true;
    if (key === 'enter') input.startQueued = true;
    if (key === 'p' || key === 'escape') input.pauseQueued = true;
    if (key === 'r') input.restartQueued = true;
    if (key === 'm') input.muteQueued = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    if (event.button === 2) input.dashQueued = true;
    else {
      input.firing = true;
      input.startQueued = true;
    }
  });
  window.addEventListener('mouseup', () => {
    input.firing = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function readSailVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const length = Math.hypot(x, y);
  if (length === 0) return { x: 0, y: 0, moving: false };
  return { x: x / length, y: y / length, moving: true };
}

export function consumeQueued(input, field) {
  const value = input[field];
  input[field] = false;
  return value;
}
