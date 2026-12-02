// Nova Harvest — keyboard and mouse input, read once per frame by the world.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    mouseX: null,
    mouseActive: false,
    pressed: new Set(),
    clicked: false,
  };

  const down = (e) => {
    if (e.repeat) return;
    input.pressed.add(e.code);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (['ArrowLeft', 'ArrowRight', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  };
  const up = (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  };
  const mouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 960;
    input.mouseActive = true;
  };
  const mouseDown = (e) => {
    mouseMove(e);
    input.clicked = true;
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);

  // Edge-triggered keys: true once, then cleared when the frame ends.
  input.wasPressed = (code) => input.pressed.has(code);
  input.endFrame = () => {
    input.pressed.clear();
    input.clicked = false;
  };
  return input;
}
