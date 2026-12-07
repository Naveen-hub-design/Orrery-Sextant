import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './constants.js';
import { Game } from './game.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

/**
 * Resize canvas display dimensions preserving 16:9 aspect ratio
 * and scale internal backing store for crisp high-DPI rendering.
 */
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const targetAspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;

  let displayW = vw;
  let displayH = vw / targetAspect;
  if (displayH > vh) {
    displayH = vh;
    displayW = vh * targetAspect;
  }

  // Slight padding around shell with safe minimum floor
  displayW = Math.max(320, Math.floor(displayW * 0.98));
  displayH = Math.max(180, Math.floor(displayH * 0.98));

  canvas.style.width = `${displayW}px`;
  canvas.style.height = `${displayH}px`;

  canvas.width = Math.round(LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resizeCanvas);
}

const game = new Game(canvas);

// Expose read-only debug hook for automated browser verification without polluting global state
window.__ORRERY_SEXTANT__ = game;

let lastTime = performance.now();

function frame(now) {
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  // Clamp dt to avoid huge jumps after tab switch
  const dt = Math.min(rawDt, 0.05);

  game.update(dt);
  game.render();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
