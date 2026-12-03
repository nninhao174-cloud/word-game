// Rhyme Riot — everything the player sees, drawn on one canvas at 1280x800.
// No images, no fonts over the network: gradients, tiles and system type only,
// so the game looks the same offline and in a screenshot.
import { GAME, STAGE } from './config.js';
import { currentFamily, currentFamilyIndex } from './world.js';
import { keyLayout } from './keyboard.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE_COLORS = ['#ffd23f', '#ff5da2', '#3fd9ff', '#7cfc9a', '#ff9f43', '#b388ff', '#ff6b6b', '#4ecdc4'];
const INK = '#ffffff';
const MUTED = '#cbb8ff';
const PANEL = 'rgba(255,255,255,0.08)';
const PANEL_LINE = 'rgba(255,255,255,0.22)';

// Fixed confetti letters behind everything, placed once from a seed so every
// frame and every screenshot agrees with the last.
const BG_LETTERS = (() => {
  const rng = makeRandom(7);
  const letters = 'RHYMEPLAYWORDSOUNDBEATCHAINSTAR';
  const out = [];
  for (let i = 0; i < 30; i += 1) {
    out.push({
      ch: letters[Math.floor(rng() * letters.length)],
      x: rng() * STAGE.width,
      y: rng() * STAGE.height,
      size: 34 + rng() * 56,
      alpha: 0.05 + rng() * 0.07,
      speed: 6 + rng() * 14,
      phase: rng() * Math.PI * 2,
    });
  }
  return out;
})();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 700, align = 'center', font = 'Arial') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function pill(ctx, x, y, w, h, bg, line) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawBackground(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  grad.addColorStop(0, '#1c0b33');
  grad.addColorStop(0.55, '#2a1650');
  grad.addColorStop(1, '#160a2b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  for (const item of BG_LETTERS) {
    const y = (item.y + Math.sin(now * 0.3 + item.phase) * 10 + now * item.speed * 0.2) % STAGE.height;
    ctx.globalAlpha = item.alpha;
    text(ctx, item.ch, item.x, y, item.size, '#ffffff', 800);
  }
  ctx.globalAlpha = 1;
}

function letterTiles(ctx, word, cx, y, size, gap) {
  const w = size + 6;
  const total = word.length * w + (word.length - 1) * gap;
  let x = cx - total / 2;
  for (let i = 0; i < word.length; i += 1) {
    const color = TILE_COLORS[i % TILE_COLORS.length];
    rr(ctx, x, y, w, size + 14, 12);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = '#241335';
    ctx.font = `900 ${size}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word[i], x + w / 2, y + (size + 14) / 2 + 2);
    x += w + gap;
  }
}

function drawTitle(ctx, world, now) {
  // Giant title in rainbow tiles.
  letterTiles(ctx, 'RHYME', STAGE.width / 2, 92, 84, 10);
  letterTiles(ctx, 'RIOT', STAGE.width / 2, 210, 84, 10);
  text(ctx, GAME.tagline, STAGE.width / 2, 342, 30, '#ffd23f', 800);

  // Demo chain: the twist, already lit so the cover reads at a glance.
  // Four 132px pills with 36px arrow gaps: 636px wide, centred on 640.
  const demo = ['LIGHT', 'NIGHT', 'BRIGHT', 'FLIGHT'];
  const panelY = 372;
  rr(ctx, 190, panelY, 900, 84, 16);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'RHYME THE TARGET — CHAIN THE SOUND', STAGE.width / 2, panelY + 20, 17, MUTED, 700);
  let dx = 322;
  for (let i = 0; i < demo.length; i += 1) {
    const lit = i < world.demoLit;
    ctx.globalAlpha = lit ? 1 : 0.35;
    pill(ctx, dx, panelY + 38, 132, 34, TILE_COLORS[i % TILE_COLORS.length], null);
    text(ctx, demo[i], dx + 66, panelY + 56, 20, '#241335', 900);
    ctx.globalAlpha = 1;
    dx += 132;
    if (i < demo.length - 1) {
      text(ctx, '→', dx + 18, panelY + 56, 24, '#ffd23f', 900);
      dx += 36;
    }
  }

  // How to play: rules, controls and the twist, all on the cover.
  const hy = 472;
  rr(ctx, 190, hy, 900, 218, 16);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', STAGE.width / 2, hy + 28, 22, '#3fd9ff', 900);
  const rules = [
    '1  TYPE a word that rhymes with the big word — NIGHT rhymes with LIGHT.',
    '2  Every rhyme scores, adds +3 seconds and grows your chain ×1 → ×4.',
    '3  Five rhymes finish a family (+25) and a new sound starts. ★ star words score double.',
  ];
  rules.forEach((rule, i) => text(ctx, rule, STAGE.width / 2, hy + 66 + i * 30, 19, INK, 600));
  text(ctx, 'TYPE on your keyboard or tap the keys  ·  ENTER submits  ·  wrong word −5s', STAGE.width / 2, hy + 164, 18, MUTED, 600);
  text(ctx, 'The twist is SOUND, not spelling — what it sounds like is what counts.', STAGE.width / 2, hy + 192, 18, '#ffd23f', 700);

  const pulse = 0.65 + 0.35 * Math.sin(now * 4);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  PRESS ENTER OR CLICK TO PLAY', STAGE.width / 2, 724, 30, '#ffffff', 900);
  ctx.globalAlpha = 1;
  text(ctx, '90 seconds  ·  15 rhyme families  ·  star words ★ score double', STAGE.width / 2, 764, 17, MUTED, 600);
}

function drawHud(ctx, world) {
  // Time pill with a draining bar.
  pill(ctx, 24, 18, 230, 52, 'rgba(0,0,0,0.35)', world.timeLeft <= 10 ? '#ff5da2' : PANEL_LINE);
  const timeColor = world.timeLeft <= 10 ? '#ff5da2' : INK;
  text(ctx, `⏱ ${Math.ceil(world.timeLeft)}s`, 139, 45, 26, timeColor, 900);
  const frac = Math.max(0, world.timeLeft / GAME.maxSeconds);
  rr(ctx, 40, 58, 198, 6, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  rr(ctx, 40, 58, 198 * frac, 6, 3);
  ctx.fillStyle = world.timeLeft <= 10 ? '#ff5da2' : '#7cfc9a';
  ctx.fill();

  // Score pill.
  pill(ctx, 274, 18, 240, 52, 'rgba(0,0,0,0.35)', PANEL_LINE);
  text(ctx, `SCORE  ${world.score}`, 394, 45, 26, '#ffd23f', 900);

  // Chain pill with a fill meter.
  const mult = 1 + Math.min(Math.floor(world.chain / GAME.chainStep), GAME.chainMax - 1);
  pill(ctx, 534, 18, 240, 52, 'rgba(0,0,0,0.35)', PANEL_LINE);
  text(ctx, `CHAIN ${world.chain}  ×${mult}`, 654, 45, 26, '#ff5da2', 900);
  const chainFrac = (world.chain % GAME.chainStep) / GAME.chainStep;
  rr(ctx, 550, 58, 208, 6, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  rr(ctx, 550, 58, 208 * chainFrac, 6, 3);
  ctx.fillStyle = '#ff5da2';
  ctx.fill();

  // Family badge with progress dots.
  const family = currentFamily(world);
  pill(ctx, 794, 18, 462, 52, 'rgba(0,0,0,0.35)', PANEL_LINE);
  text(ctx, `${family.sound} FAMILY`, 1025, 36, 22, '#3fd9ff', 900);
  for (let i = 0; i < GAME.familyGoal; i += 1) {
    ctx.beginPath();
    ctx.arc(948 + i * 26, 56, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < world.familyCount ? '#7cfc9a' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  text(ctx, `${world.familyCount}/${GAME.familyGoal} to finish`, 1150, 56, 14, MUTED, 600);
}

function drawPlay(ctx, world, ui) {
  drawHud(ctx, world);
  const family = currentFamily(world);

  // The target word, huge and glowing.
  text(ctx, 'RHYMES WITH', STAGE.width / 2, 128, 20, MUTED, 800);
  ctx.save();
  ctx.shadowColor = '#ff5da2';
  ctx.shadowBlur = 34;
  text(ctx, family.target, STAGE.width / 2, 208, 118, INK, 900);
  ctx.restore();
  pill(ctx, STAGE.width / 2 - 150, 268, 300, 40, 'rgba(63,217,255,0.16)', '#3fd9ff');
  text(ctx, `★ ${family.star} scores double`, STAGE.width / 2, 289, 18, '#3fd9ff', 700);

  // Found-word tiles for THIS family only (a tile must rhyme with the big
  // word above it), plus the round total underneath.
  const mine = world.found.filter((f) => f.family === currentFamilyIndex(world));
  let fx = 190;
  let fy = 336;
  for (const found of mine) {
    const w = 26 + found.word.length * 17;
    if (fx + w > 1090) {
      fx = 190;
      fy += 52;
    }
    rr(ctx, fx, fy, w, 42, 10);
    ctx.fillStyle = found.star ? '#ffd23f' : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = found.star ? '#ffd23f' : PANEL_LINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, (found.star ? '★ ' : '') + found.word, fx + w / 2, fy + 22, 20, found.star ? '#241335' : INK, 800);
    fx += w + 10;
  }
  if (mine.length === 0) {
    text(ctx, 'Your rhymes land here — type one and hit ENTER', STAGE.width / 2, 360, 20, MUTED, 600);
  } else {
    text(ctx, `${world.correct} rhymes this round  ·  ${world.familiesDone} ${world.familiesDone === 1 ? 'family' : 'families'} done`, STAGE.width / 2, 545, 18, MUTED, 600);
  }

  // Typed-word box with caret.
  const boxY = 452;
  rr(ctx, 360, boxY, 560, 72, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  const shown = world.buffer.length > 0 ? world.buffer : 'TYPE A RHYME…';
  text(ctx, shown, STAGE.width / 2, boxY + 38, 34, world.buffer.length > 0 ? INK : 'rgba(255,255,255,0.4)', 900);
  if (world.buffer.length > 0) {
    const caretX = STAGE.width / 2 + shown.length * 11 + 8;
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(caretX, boxY + 18, 4, 36);
  }

  // Floating feedback popups, stacked so two at once never print over each
  // other — or over the tiles above and the typed-word box below.
  for (let i = 0; i < ui.popups.length; i += 1) {
    const popup = ui.popups[i];
    const age = popup.age;
    if (age > 1.4) continue;
    const alpha = age < 0.9 ? 1 : 1 - (age - 0.9) / 0.5;
    const rise = age * 46;
    ctx.globalAlpha = alpha;
    const color = popup.kind === 'wrong' ? '#ff5da2' : popup.kind === 'star' ? '#ffd23f' : popup.kind === 'family' ? '#7cfc9a' : '#ffffff';
    text(ctx, popup.text, STAGE.width / 2, 436 - i * 32 - rise, 26, color, 900);
    ctx.globalAlpha = 1;
  }

  // On-screen keyboard.
  for (const key of keyLayout()) {
    const isEnter = key.kind === 'enter';
    const isBack = key.kind === 'back';
    rr(ctx, key.x, key.y, key.w, key.h, 10);
    ctx.fillStyle = isEnter ? '#7cfc9a' : isBack ? '#ff5da2' : 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = PANEL_LINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, key.label, key.x + key.w / 2, key.y + key.h / 2 + 1, isEnter ? 20 : 24, isEnter || isBack ? '#241335' : INK, 800);
  }

  // Wrong-answer flash.
  if (ui.shake > 0) {
    ctx.fillStyle = `rgba(255, 60, 90, ${ui.shake * 0.22})`;
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  }
}

function drawOver(ctx, world, now) {
  text(ctx, "TIME'S UP!", STAGE.width / 2, 120, 84, '#ffd23f', 900);
  text(ctx, `FINAL SCORE`, STAGE.width / 2, 196, 22, MUTED, 800);
  text(ctx, `${world.score}`, STAGE.width / 2, 268, 96, INK, 900);

  const stats = [
    ['WORDS FOUND', `${world.correct}`],
    ['BEST CHAIN', `${world.bestChain}`],
    ['ACCURACY', `${Math.round((world.correct / Math.max(1, world.correct + world.wrong)) * 100)}%`],
    ['FAMILIES DONE', `${world.familiesDone}`],
  ];
  let sx = 250;
  for (const [label, value] of stats) {
    rr(ctx, sx, 340, 190, 96, 14);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.strokeStyle = PANEL_LINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, label, sx + 95, 372, 16, MUTED, 700);
    text(ctx, value, sx + 95, 406, 34, INK, 900);
    sx += 210;
  }

  // Best words of the round.
  text(ctx, 'YOUR BEST RHYMES', STAGE.width / 2, 486, 20, MUTED, 800);
  const best = world.found.slice().sort((a, b) => b.points - a.points).slice(0, 8);
  let bx = STAGE.width / 2 - (best.length * 132) / 2 + 6;
  for (const found of best) {
    pill(ctx, bx, 510, 120, 40, found.star ? '#ffd23f' : 'rgba(255,255,255,0.14)', null);
    text(ctx, (found.star ? '★ ' : '') + found.word, bx + 60, 531, 18, found.star ? '#241335' : INK, 800);
    text(ctx, `+${found.points}`, bx + 60, 566, 15, MUTED, 700);
    bx += 132;
  }
  if (best.length === 0) text(ctx, 'No rhymes landed — the next round is yours.', STAGE.width / 2, 530, 20, MUTED, 600);

  const pulse = 0.65 + 0.35 * Math.sin(now * 4);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  PRESS ENTER TO PLAY AGAIN', STAGE.width / 2, 660, 28, '#ffffff', 900);
  ctx.globalAlpha = 1;
}

/** Draw the whole frame. `ui` carries the clock, popups and shake. */
export function draw(ctx, world, ui) {
  drawBackground(ctx, ui.now);
  if (world.state === 'title') drawTitle(ctx, world, ui.now);
  else if (world.state === 'playing') drawPlay(ctx, world, ui);
  else drawOver(ctx, world, ui.now);
}
