// Keyboard and pointer input. Keys are tracked as held state; the game loop reads a
// movement vector each step, so controls answer in the same frame they are pressed.
// A held pointer steers the drone toward the pointer instead.

export function createInput(canvas, toField) {
  const keys = new Set();
  const pointer = { down: false, x: 0, y: 0 };
  let pressed = new Set();

  function onKeyDown(event) {
    const code = event.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) event.preventDefault();
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onPointerDown(event) {
    pointer.down = true;
    const p = toField(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pressed.add('Pointer');
  }
  function onPointerMove(event) {
    if (!pointer.down) return;
    const p = toField(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
  }
  function onPointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  /** Movement intent for one step: {x, y} each -1..1, plus a pointer target when held. */
  function read() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    const result = { x, y, pointer: pointer.down ? { x: pointer.x, y: pointer.y } : null, pressed };
    pressed = new Set();
    return result;
  }

  return { read };
}
