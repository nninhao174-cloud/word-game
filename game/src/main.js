// Rhyme Riot — the browser entry point: the loop, the screens, the wiring
// between typed words and the world, and the ?shot= staging for screenshots.
import { STAGE } from './config.js';
import { attachInput } from './input.js';
import { createWorld, startGame, stepWorld, submitWord } from './world.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = STAGE.width;
canvas.height = STAGE.height;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

const world = createWorld(seed);
const ui = { now: 0, popups: [], shake: 0 };

// In shot mode the frame is staged once and frozen, so the screenshot is
// the same every run; in play mode the clock is real.
if (shotName !== null) {
  stageShot(shotName, world);
  ui.now = 2.0;
  syncPopups();
  draw(ctx, world, ui);
  announce();
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  attachInput(canvas, {
    onLetter(letter) {
      if (world.state !== 'playing') return;
      if (world.buffer.length < 14) world.buffer += letter;
    },
    onBackspace() {
      world.buffer = world.buffer.slice(0, -1);
    },
    onEnter() {
      if (world.state === 'title' || world.state === 'over') {
        startGame(world);
        announce();
        return;
      }
      const result = submitWord(world, world.buffer);
      world.buffer = '';
      if (result === 'wrong' || result === 'used') ui.shake = 1;
      syncPopups();
      announce();
    },
    onTap() {
      if (world.state === 'title' || world.state === 'over') {
        startGame(world);
        announce();
      }
    },
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    ui.now = now / 1000;
    stepWorld(world, dt);
    for (const popup of ui.popups) popup.age += dt;
    ui.popups = ui.popups.filter((popup) => popup.age <= 1.4);
    ui.shake = Math.max(0, ui.shake - dt * 1.6);
    draw(ctx, world, ui);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the world's fresh events as rising popups the renderer can float.
// Two at most: a third would stack into the word tiles above the box.
function syncPopups() {
  ui.popups = world.events.slice(-2).map((event) => ({ ...event, age: 0 }));
}

function announce() {
  if (world.state === 'playing') {
    status.textContent = `Score ${world.score}, ${Math.ceil(world.timeLeft)} seconds left, chain ${world.chain}.`;
  } else if (world.state === 'over') {
    status.textContent = `Time up. Final score ${world.score}, ${world.correct} rhymes found.`;
  } else {
    status.textContent = 'Rhyme Riot: type words that rhyme with the big word. Press Enter to play.';
  }
}

// Scale the 1280x800 stage to the window while keeping its shape.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
  canvas.style.width = `${Math.floor(STAGE.width * scale)}px`;
  canvas.style.height = `${Math.floor(STAGE.height * scale)}px`;
}
