import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './constants.js';

const PREVENT_SCROLL_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

/**
 * Unified keyboard and pointer input manager.
 * Maps browser pointer coordinates accurately into 1280x720 logical space.
 */
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.keysJustPressed = new Set();

    this.mouseX = LOGICAL_WIDTH / 2;
    this.mouseY = LOGICAL_HEIGHT / 2;
    this.pressX = this.mouseX;
    this.pressY = this.mouseY;
    this.mouseDown = false;
    this.mouseJustPressed = false;
    this.mouseJustReleased = false;

    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundPointerDown = this._onPointerDown.bind(this);
    this._boundPointerMove = this._onPointerMove.bind(this);
    this._boundPointerUp = this._onPointerUp.bind(this);
    this._boundBlur = this.clearAll.bind(this);

    window.addEventListener('keydown', this._boundKeyDown, { passive: false });
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundBlur);
    canvas.addEventListener('pointerdown', this._boundPointerDown);
    window.addEventListener('pointermove', this._boundPointerMove);
    window.addEventListener('pointerup', this._boundPointerUp);
    window.addEventListener('pointercancel', this._boundPointerUp);
  }

  _updatePointerCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseX = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    this.mouseY = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
  }

  _onKeyDown(e) {
    if (PREVENT_SCROLL_CODES.has(e.code)) {
      e.preventDefault();
    }
    if (!this.keysDown.has(e.code)) {
      this.keysJustPressed.add(e.code);
    }
    this.keysDown.add(e.code);
  }

  _onKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  _onPointerDown(e) {
    if (e.button !== 0) return;
    this._updatePointerCoords(e);
    this.pressX = this.mouseX;
    this.pressY = this.mouseY;
    this.mouseDown = true;
    this.mouseJustPressed = true;
  }

  _onPointerMove(e) {
    this._updatePointerCoords(e);
  }

  _onPointerUp(e) {
    if (e.button !== 0) return;
    this._updatePointerCoords(e);
    if (this.mouseDown) {
      this.mouseJustReleased = true;
    }
    this.mouseDown = false;
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  isPrecisionHeld() {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight');
  }

  getMoveAxes() {
    let x = 0;
    let y = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    return { x, y, active: len > 0 };
  }

  wasPressed(code) {
    return this.keysJustPressed.has(code);
  }

  consumeJustPressed(code) {
    if (this.keysJustPressed.has(code)) {
      this.keysJustPressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame() {
    this.keysJustPressed.clear();
    this.mouseJustPressed = false;
    this.mouseJustReleased = false;
  }

  clearAll() {
    this.keysDown.clear();
    this.keysJustPressed.clear();
    this.mouseDown = false;
    this.mouseJustPressed = false;
    this.mouseJustReleased = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundBlur);
    this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
    window.removeEventListener('pointermove', this._boundPointerMove);
    window.removeEventListener('pointerup', this._boundPointerUp);
    window.removeEventListener('pointercancel', this._boundPointerUp);
  }
}
