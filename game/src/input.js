// Keyboard + mouse input. Keys are read per frame; clicks gather, swing, or
// start the game depending on where they land.
export function newInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    gather: false,
    mouse: { x: 0, y: 0, clicked: false },
  };
}

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyE: 'gather',
};

export function bindInput(input, canvas, game) {
  window.addEventListener('keydown', (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
    }
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      game.onCraftKey(Number(e.code.slice(-1)) - 1);
    }
    if (e.code === 'KeyQ') game.onEatKey();
    if (e.code === 'Space') {
      game.onSwingKey();
      e.preventDefault();
    }
    if (e.code === 'Enter' && game.mode === 'title') game.start();
    if (e.code === 'KeyR' && game.mode === 'over') game.restart();
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.y = ((e.clientY - r.top) / r.height) * 720;
    input.mouse.clicked = true;
    if (game.mode === 'title') game.start();
  });
}
