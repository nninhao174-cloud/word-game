// Rhyme Riot — keyboard and mouse input. Physical keyboard types letters,
// Backspace deletes, Enter submits; the on-screen keyboard does the same
// with clicks. Pointer coordinates are mapped into stage space so clicks
// land on the key the renderer drew.
import { STAGE } from './config.js';
import { keyAt } from './keyboard.js';

/**
 * Wire input to the canvas. `handlers` is { onLetter, onBackspace, onEnter,
 * onTap } — onTap fires for a click/tap that hits no key (title/again use it
 * to start). Returns a detach function (unused by the game, kept for tests).
 */
export function attachInput(canvas, handlers) {
  function stagePoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
    };
  }

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter') {
      event.preventDefault();
      handlers.onEnter();
    } else if (key === 'Backspace') {
      event.preventDefault();
      handlers.onBackspace();
    } else if (/^[a-zA-Z]$/.test(key)) {
      handlers.onLetter(key.toUpperCase());
    }
  }

  function onPointerDown(event) {
    const point = stagePoint(event);
    const key = keyAt(point.x, point.y);
    if (key === null) {
      handlers.onTap();
      return;
    }
    if (key.kind === 'letter') handlers.onLetter(key.label);
    else if (key.kind === 'back') handlers.onBackspace();
    else handlers.onEnter();
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('pointerdown', onPointerDown);
  };
}
