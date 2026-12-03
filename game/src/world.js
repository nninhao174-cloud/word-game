// Rhyme Riot — the pure game rules. No DOM, no canvas, no clock: the caller
// steps time forward and feeds typed words in, so the same seed always
// replays the same game and the sim test can run it in Node.
import { GAME, SCORE } from './config.js';
import { FAMILIES, rhymesWith } from './words.js';
import { makeRandom, shuffle } from './random.js';

export const STATE_TITLE = 'title';
export const STATE_PLAYING = 'playing';
export const STATE_OVER = 'over';

/** Chain multiplier: every GAME.chainStep chain adds x1, capped at x4. */
export function chainMultiplier(chain) {
  return 1 + Math.min(Math.floor(chain / GAME.chainStep), GAME.chainMax - 1);
}

/** Points for one rhyme before the chain multiplier. Star words count double. */
export function wordPoints(word, isStar) {
  const base = SCORE.base + SCORE.perExtraLetter * Math.max(0, word.length - 3);
  return isStar ? base * GAME.starMultiplier : base;
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const order = shuffle(rng, FAMILIES.map((_, i) => i));
  return {
    seed,
    rng,
    state: STATE_TITLE,
    timeLeft: GAME.startSeconds,
    score: 0,
    chain: 0,
    bestChain: 0,
    correct: 0,
    wrong: 0,
    familiesDone: 0,
    familyPos: 0,
    familyOrder: order,
    familyCount: 0,
    used: new Set(),
    found: [],
    buffer: '',
    // Feedback for the renderer: { kind, text, points } entries, newest last.
    events: [],
    // Title-screen demo chain (staged, not played): lit from the start, so the
    // cover shows the twist at a glance.
    demoLit: 4,
  };
}

export function currentFamily(world) {
  return FAMILIES[currentFamilyIndex(world)];
}

export function currentFamilyIndex(world) {
  return world.familyOrder[world.familyPos % world.familyOrder.length];
}

function advanceFamily(world) {
  world.familiesDone += 1;
  world.score += GAME.familyBonus;
  world.events.push({ kind: 'family', text: `FAMILY COMPLETE  +${GAME.familyBonus}`, points: GAME.familyBonus });
  world.familyCount = 0;
  world.used = new Set();
  world.familyPos += 1;
  if (world.familyPos >= world.familyOrder.length) {
    world.familyOrder = shuffle(world.rng, FAMILIES.map((_, i) => i));
    world.familyPos = 0;
  }
}

export function startGame(world) {
  world.state = STATE_PLAYING;
  world.timeLeft = GAME.startSeconds;
  world.score = 0;
  world.chain = 0;
  world.bestChain = 0;
  world.correct = 0;
  world.wrong = 0;
  world.familiesDone = 0;
  world.familyPos = 0;
  world.familyCount = 0;
  world.used = new Set();
  world.found = [];
  world.buffer = '';
  world.events = [];
  world.familyOrder = shuffle(world.rng, FAMILIES.map((_, i) => i));
}

/**
 * Feed one typed word in. Returns 'ok' | 'wrong' | 'used' | 'empty'.
 * A rhyme scores, adds time and grows the chain; anything else costs time
 * and breaks the chain. The timer hitting zero ends the game.
 */
export function submitWord(world, raw) {
  if (world.state !== STATE_PLAYING) return 'empty';
  const word = String(raw || '').trim().toUpperCase();
  if (word.length === 0) return 'empty';
  const family = currentFamily(world);
  if (world.used.has(word)) {
    world.wrong += 1;
    world.chain = 0;
    world.timeLeft -= GAME.wrongPenaltySeconds;
    world.events.push({ kind: 'wrong', text: `${word} — ALREADY USED`, points: 0 });
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      world.state = STATE_OVER;
    }
    return 'used';
  }
  if (!rhymesWith(word, currentFamilyIndex(world))) {
    world.wrong += 1;
    world.chain = 0;
    world.timeLeft -= GAME.wrongPenaltySeconds;
    world.events.push({ kind: 'wrong', text: `${word} — DOESN'T RHYME`, points: 0 });
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      world.state = STATE_OVER;
    }
    return 'wrong';
  }
  const mult = chainMultiplier(world.chain);
  const isStar = word === family.star;
  const points = wordPoints(word, isStar) * mult;
  world.score += points;
  world.chain += 1;
  world.bestChain = Math.max(world.bestChain, world.chain);
  world.correct += 1;
  world.familyCount += 1;
  world.used.add(word);
  world.found.push({ word, points, star: isStar, family: currentFamilyIndex(world) });
  world.timeLeft = Math.min(GAME.maxSeconds, world.timeLeft + GAME.bonusSeconds);
  world.events.push({
    kind: isStar ? 'star' : 'score',
    text: isStar ? `★ ${word}  +${points}` : `${word}  +${points}`,
    points,
  });
  if (world.familyCount >= GAME.familyGoal) advanceFamily(world);
  return 'ok';
}

/** Advance the clock by dt seconds; the round ends when time runs out. */
export function stepWorld(world, dt) {
  if (world.state !== STATE_PLAYING) return;
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.state = STATE_OVER;
  }
}

/** Accuracy across submitted words, 0..1 (1 when nothing was submitted). */
export function accuracy(world) {
  const total = world.correct + world.wrong;
  return total === 0 ? 1 : world.correct / total;
}
