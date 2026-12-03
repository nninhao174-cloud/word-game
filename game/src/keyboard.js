// Rhyme Riot — on-screen keyboard geometry. One layout, shared by the
// renderer (which draws the keys) and input (which hit-tests clicks), so a
// key can never be drawn somewhere it cannot be pressed.
import { KEY_ROWS, STAGE } from './config.js';

const KEY_W = 84;
const KEY_H = 56;
const GAP = 10;
const ROW_Y = [566, 632, 698];

/** Rects for every key: letters plus ENTER and backspace on the bottom row. */
export function keyLayout() {
  const keys = [];
  for (let r = 0; r < KEY_ROWS.length; r += 1) {
    const row = KEY_ROWS[r];
    let width = row.length * KEY_W + (row.length - 1) * GAP;
    if (r === 2) width += 150 + 110 + GAP * 2;
    let x = (STAGE.width - width) / 2;
    const y = ROW_Y[r];
    for (const letter of row) {
      keys.push({ label: letter, kind: 'letter', x, y, w: KEY_W, h: KEY_H });
      x += KEY_W + GAP;
    }
    if (r === 2) {
      keys.push({ label: 'ENTER', kind: 'enter', x, y, w: 150, h: KEY_H });
      x += 150 + GAP;
      keys.push({ label: '⌫', kind: 'back', x, y, w: 110, h: KEY_H });
    }
  }
  return keys;
}

/** The key whose rect holds the stage point (x, y), or null. */
export function keyAt(x, y) {
  for (const key of keyLayout()) {
    if (x >= key.x && x <= key.x + key.w && y >= key.y && y <= key.y + key.h) return key;
  }
  return null;
}
