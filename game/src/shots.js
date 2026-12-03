// Rhyme Riot — the screenshot scenes behind ?shot=title|play|combo|end.
// Each one plays the real rules forward from a fresh world, steered by a
// simple autopilot that types real rhymes, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { GAME } from './config.js';
import { currentFamily, startGame, stepWorld, submitWord } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 20;
const COMBO_WORDS = 8;

/** Next unused rhyme of the current family, or null when it is exhausted. */
function nextRhyme(world, used) {
  const family = currentFamily(world);
  for (const word of family.words) {
    if (!used.has(word)) return word;
  }
  return null;
}

/**
 * Play forward for `seconds`, typing a valid rhyme every `every` seconds;
 * `careless` also types a wrong word every other turn, draining the clock.
 */
function autopilot(world, seconds, every, careless) {
  const used = new Set();
  let typed = 0;
  let nextAt = 1.0;
  let steps = 0;
  const limit = Math.round(seconds / STEP);
  while (steps < limit && world.state === 'playing') {
    stepWorld(world, STEP);
    steps += 1;
    const t = steps * STEP;
    if (t >= nextAt) {
      if (careless && typed % 2 === 1) {
        submitWord(world, 'ZZZQ');
      } else {
        const word = nextRhyme(world, used);
        if (word === null) break;
        used.add(word);
        submitWord(world, word);
        if (world.familyCount === 0) used.clear();
      }
      typed += 1;
      nextAt = t + every;
    }
  }
  return typed;
}

/**
 * Set `world` to the named scene (title, play, combo or end; anything else is
 * title) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play' || name === 'combo' || name === 'end') {
    startGame(world);
    if (name === 'play') {
      autopilot(world, PLAY_SECONDS, 1.6, false);
      world.buffer = 'BRIG';
      return { screen: SCREEN_PLAY };
    }
    if (name === 'combo') {
      // Eight quick rhymes: the chain meter at x3 and fresh score popups.
      autopilot(world, 12, 0.9, false);
      world.buffer = 'FLIG';
      return { screen: SCREEN_PLAY };
    }
    // Play well first (a real chain), then go careless: wrong words bleed
    // 5 s each until the clock dies.
    autopilot(world, 20, 1.2, false);
    autopilot(world, GAME.maxSeconds * 2, 0.8, true);
    return { screen: SCREEN_OVER };
  }
  world.demoLit = 4;
  return { screen: SCREEN_TITLE };
}
