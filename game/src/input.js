// LUMEN DRIFT — keyboard and mouse input.
// One clear job: turn raw DOM events into a tidy frame-by-frame state the
// simulation reads (held keys, edge-triggered presses, aim point, buttons).

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 640;
    this.mouseY = 360;
    this.mouseDown = false;
    this.mousePressed = false;
    this.rightDown = false;
    this.rightPressed = false;
    this.anyKey = false;
  }

  attach(element) {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keys.add(event.code);
        this.pressed.add(event.code);
        this.anyKey = true;
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      this.rightDown = false;
    });
    element.addEventListener('mousemove', (event) => {
      const rect = element.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    });
    element.addEventListener('mousedown', (event) => {
      if (event.button === 0) {
        this.mouseDown = true;
        this.mousePressed = true;
      }
      if (event.button === 2) {
        this.rightDown = true;
        this.rightPressed = true;
      }
      this.anyKey = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
      if (event.button === 2) this.rightDown = false;
    });
    element.addEventListener('contextmenu', (event) => {
      event.preventDefault();
    });
  }

  /** True while the key is held down. */
  held(code) {
    return this.keys.has(code);
  }

  /** True only on the frame the key went down. */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** True only on the frame the left mouse button went down. */
  get mouseClicked() {
    return this.mousePressed;
  }

  /** True only on the frame the right mouse button went down. */
  get rightClicked() {
    return this.rightPressed;
  }

  /** Movement vector from WASD or arrow keys, normalised. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held('KeyA') || this.held('ArrowLeft')) x -= 1;
    if (this.held('KeyD') || this.held('ArrowRight')) x += 1;
    if (this.held('KeyW') || this.held('ArrowUp')) y -= 1;
    if (this.held('KeyS') || this.held('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  /** Clear the edge-triggered presses; called once per frame after the step. */
  endFrame() {
    this.pressed.clear();
    this.mousePressed = false;
    this.rightPressed = false;
    this.anyKey = false;
  }

  /** Fake a key press (used by the screenshot autopilot and tests). */
  fakePress(code) {
    this.keys.add(code);
    this.pressed.add(code);
  }

  /** Release a faked key. */
  fakeRelease(code) {
    this.keys.delete(code);
  }
}
