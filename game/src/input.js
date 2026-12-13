// Mouse and keyboard input, translated into tile-level intents.
import { TILE } from './render.js';
import { BOARD_WIDTH, BOARD_HEIGHT } from './config.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * BOARD_WIDTH);
  const y = Math.floor((event.clientY - rect.top) / rect.height * BOARD_HEIGHT);
  if (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) return null;
  return { x, y };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => handlers.onHover(tileFromEvent(canvas, event)));
  canvas.addEventListener('mouseleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (event) => {
    const tile = tileFromEvent(canvas, event);
    if (tile) handlers.onTile(tile);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1],
      arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0],
      arrowright: [1, 0], d: [1, 0],
    };
    if (moves[key]) {
      event.preventDefault();
      handlers.onCursorMove(moves[key][0], moves[key][1]);
    } else if (key === 'enter') {
      event.preventDefault();
      handlers.onConfirm();
    } else if (key === ' ' || key === 'e') {
      event.preventDefault();
      handlers.onWait();
    } else if (key === 'q') {
      handlers.onAbility();
    } else if (key === 'escape') {
      handlers.onCancel();
    } else if (key === 'tab') {
      event.preventDefault();
      handlers.onCycleTarget();
    } else if (key === 'h') {
      handlers.onHelp();
    }
  });
  void TILE;
}
