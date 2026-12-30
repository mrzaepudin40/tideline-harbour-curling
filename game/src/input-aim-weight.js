// Input: mouse aims the skip's broom, the wheel sets weight, keys call the
// shot and work the brushes. Keyboard and mouse are both first-class.

import { VIEW, screenToWorld, clamp } from './rink-geometry.js';

export function attachInput(canvas, state, handlers) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.width / rect.width),
      y: (event.clientY - rect.top) * (VIEW.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    state.mouse = point;
    if (state.phase === 'aim') handlers.onAimMove(screenToWorld(point.x, point.y), point);
  });

  canvas.addEventListener('mousedown', (event) => {
    handlers.onFirstInteraction();
    const point = toCanvas(event);
    const button = [...state.buttons].reverse().find((b) =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    if (button) {
      handlers.onButton(button.id);
      return;
    }
    if (state.phase === 'sliding') handlers.onSweepStart();
    else if (state.phase === 'lab' && handlers.onSheetClick) {
      handlers.onSheetClick(screenToWorld(point.x, point.y), point);
    } else if (state.phase === 'aim') handlers.onAimMove(screenToWorld(point.x, point.y), point);
  });

  window.addEventListener('mouseup', () => handlers.onSweepEnd());

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (state.phase === 'aim') handlers.onWeight(event.deltaY < 0 ? 0.06 : -0.06);
  }, { passive: false });

  const held = new Set();
  window.addEventListener('keydown', (event) => {
    handlers.onFirstInteraction();
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    held.add(key);
    if (key === ' ') handlers.onSpaceDown();
    else if (key === 'enter') handlers.onDeliver();
    else if (key === 'q') handlers.onTurn(1);
    else if (key === 'e') handlers.onTurn(-1);
    else if (key === 'z' && handlers.onSpin) handlers.onSpin(-0.1);
    else if (key === 'x' && handlers.onSpin) handlers.onSpin(0.1);
    else if (key >= '1' && key <= '5') handlers.onCallIndex(Number(key) - 1);
    else if (key === 'arrowleft' || key === 'a') handlers.onAimNudge(-1);
    else if (key === 'arrowright' || key === 'd') handlers.onAimNudge(1);
    else if (key === 'arrowup' || key === 'w') handlers.onWeight(0.07);
    else if (key === 'arrowdown' || key === 's') handlers.onWeight(-0.07);
    else if (key === 'v') handlers.onButton('cycle-venue');
    else if (key === 'r') handlers.onReplay();
    else if (key === 'p') handlers.onPause();
    else if (key === 'h') handlers.onButton('help');
    else if (key === 'escape') handlers.onEscape();
    else if (key === 'c') handlers.onClearPractice();
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    held.delete(key);
    if (key === ' ') handlers.onSweepEnd();
  });

  return { held };
}

export function clampAimSpeed(speed) {
  return clamp(speed, 4.0, 8.2);
}

export function clampAimAngle(angle) {
  return clamp(angle, -0.16, 0.16);
}
