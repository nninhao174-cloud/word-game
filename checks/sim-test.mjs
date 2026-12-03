// Rhyme Riot — headless sim test. Runs the pure game logic (world.js) in
// Node, no browser, no DOM.
// Run: node checks/sim-test.mjs   (exit 1 on any failure)

import { FAMILIES, familyOf, rhymesWith } from '../game/src/words.js';
import { accuracy, chainMultiplier, createWorld, currentFamily, startGame, stepWorld, submitWord, wordPoints } from '../game/src/world.js';
import { GAME } from '../game/src/config.js';

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) {
    pass++;
    console.log(`PASS ${name}`);
  } else {
    fail++;
    console.log(`FAIL ${name} ${detail}`);
  }
}

function snapshot(world) {
  return JSON.stringify({
    t: world.timeLeft.toFixed(3),
    state: world.state,
    score: world.score,
    chain: world.chain,
    family: currentFamily(world).target,
    found: world.found.map((f) => f.word),
  });
}

function playWords(world, words) {
  for (const word of words) submitWord(world, word);
}

// 1. Word list sanity: 15 families, every word usable, no word in two families.
{
  check('15 rhyme families', FAMILIES.length === 15, `${FAMILIES.length}`);
  let ok = true;
  let detail = '';
  const seen = new Set();
  for (const family of FAMILIES) {
    if (family.words.length < 10) { ok = false; detail = `${family.sound} has ${family.words.length} words`; }
    if (!family.words.includes(family.star)) { ok = false; detail = `${family.sound} star not in words`; }
    if (family.words.includes(family.target)) { ok = false; detail = `${family.sound} target is playable`; }
    for (const word of family.words) {
      if (!/^[A-Z]+$/.test(word)) { ok = false; detail = `${word} is not plain capitals`; }
      if (seen.has(word)) { ok = false; detail = `${word} is in two families`; }
      seen.add(word);
    }
  }
  check('word list is clean', ok, detail);
  check('every family word maps back to its family', FAMILIES.every((f, i) => f.words.every((w) => familyOf(w) === i)));
  check('unknown words map to -1', familyOf('ZZZQ') === -1 && familyOf('APPLE') === -1);
  check('rhymesWith agrees with familyOf', rhymesWith('NIGHT', 0) && !rhymesWith('NIGHT', 1));
}

// 2. Determinism: the same seed and inputs replay the same game.
{
  function run(seed) {
    const w = createWorld(seed);
    startGame(w);
    playWords(w, ['NIGHT', 'BRIGHT', 'RIGHT', 'FLIGHT', 'SIGHT']);
    stepWorld(w, 10);
    return snapshot(w);
  }
  check('deterministic replay', run(1) === run(1));
  check('different seeds shuffle families differently', (() => {
    const a = createWorld(1);
    const b = createWorld(2);
    return currentFamily(a).target !== currentFamily(b).target || a.familyOrder.join() !== b.familyOrder.join();
  })());
}

// 3. A valid rhyme scores, grows the chain and adds time.
{
  const w = createWorld(5);
  startGame(w);
  const family = currentFamily(w);
  const before = w.timeLeft;
  const result = submitWord(w, family.words[0]);
  check('valid rhyme accepted', result === 'ok', result);
  check('score grows', w.score > 0, `score=${w.score}`);
  check('chain grows to 1', w.chain === 1);
  check('time bonus added', w.timeLeft > before, `${before} -> ${w.timeLeft}`);
  check('word recorded', w.found.length === 1 && w.found[0].word === family.words[0]);
}

// 4. A wrong word costs 5 s and breaks the chain.
{
  const w = createWorld(5);
  startGame(w);
  submitWord(w, currentFamily(w).words[0]);
  submitWord(w, currentFamily(w).words[1]);
  const chainBefore = w.chain;
  const timeBefore = w.timeLeft;
  const result = submitWord(w, 'APPLE');
  check('wrong word rejected', result === 'wrong', result);
  check('chain resets on wrong', w.chain === 0 && chainBefore === 2);
  check('wrong word costs 5s', Math.abs((timeBefore - w.timeLeft) - GAME.wrongPenaltySeconds) < 0.001, `${timeBefore} -> ${w.timeLeft}`);
  check('wrong count grows', w.wrong === 1);
}

// 5. A word already used in this family does not count twice.
{
  const w = createWorld(5);
  startGame(w);
  const word = currentFamily(w).words[0];
  submitWord(w, word);
  const scoreBefore = w.score;
  const result = submitWord(w, word);
  check('duplicate rejected', result === 'used', result);
  check('duplicate scores nothing', w.score === scoreBefore);
}

// 6. Star words score double, and the chain multiplier steps up.
{
  const w = createWorld(5);
  startGame(w);
  const family = currentFamily(w);
  const star = family.star;
  const plain = wordPoints('NIGHT', false);
  const starred = wordPoints(star, true);
  check('star word is double base', starred === 2 * (10 + 5 * Math.max(0, star.length - 3)), `${starred}`);
  check('plain word is base', plain === 10 + 5 * (5 - 3), `${plain}`);
  check('multiplier x1 under 4 chain', chainMultiplier(3) === 1);
  check('multiplier x2 at 4 chain', chainMultiplier(4) === 2);
  check('multiplier x4 at 12 chain', chainMultiplier(12) === 4);
  check('multiplier caps at x4', chainMultiplier(99) === 4);
  const result = submitWord(w, star);
  check('star word accepted', result === 'ok', result);
  check('star word recorded as star', w.found[0].star === true);
}

// 7. Five rhymes finish a family: +25 bonus, new family, fresh used set.
{
  const w = createWorld(5);
  startGame(w);
  const first = currentFamily(w);
  const scoreBefore = w.score;
  playWords(w, first.words.slice(0, 5));
  check('family completes at 5 rhymes', w.familiesDone === 1, `done=${w.familiesDone}`);
  check('family bonus paid', w.score >= scoreBefore + GAME.familyBonus, `score=${w.score}`);
  check('new family starts', currentFamily(w).target !== first.target);
  check('family count resets', w.familyCount === 0);
  // A word from the old family is now a wrong word, not a duplicate.
  const result = submitWord(w, first.words[0]);
  check('old family word is wrong in the new family', result === 'wrong', result);
}

// 8. The clock ends the game, and time never exceeds the cap.
{
  const w = createWorld(5);
  startGame(w);
  stepWorld(w, GAME.startSeconds);
  check('timeout ends the game', w.state === 'over', w.state);
  check('time clamps at zero', w.timeLeft === 0);
  const v = createWorld(5);
  startGame(v);
  v.timeLeft = GAME.maxSeconds - 1;
  submitWord(v, currentFamily(v).words[0]);
  check('time bonus caps at 99s', v.timeLeft === GAME.maxSeconds, `${v.timeLeft}`);
  check('no scoring after game over', submitWord(w, 'NIGHT') === 'empty');
}

// 9. Wrong words can drain the clock to zero.
{
  const w = createWorld(5);
  startGame(w);
  w.timeLeft = 6;
  submitWord(w, 'APPLE');
  check('one wrong word leaves 1s', w.timeLeft === 1, `${w.timeLeft}`);
  submitWord(w, 'ORANGE');
  check('second wrong word ends the game', w.state === 'over' && w.timeLeft === 0);
}

// 10. Accuracy and best chain track the round.
{
  const w = createWorld(5);
  startGame(w);
  playWords(w, [currentFamily(w).words[0], currentFamily(w).words[1], 'APPLE']);
  check('accuracy is 2 of 3', Math.abs(accuracy(w) - 2 / 3) < 0.001, `${accuracy(w)}`);
  check('best chain remembers the peak', w.bestChain === 2, `best=${w.bestChain}`);
}

// 11. A full round finishes: many words, several families, game over.
{
  const w = createWorld(9);
  startGame(w);
  let guard = 0;
  // Each word banks +3 s, so step 4 s a round: the clock drains about 1 s
  // a word and the round still ends.
  while (w.state === 'playing' && guard < 300) {
    const family = currentFamily(w);
    const next = family.words.find((word) => !w.used.has(word));
    if (next) submitWord(w, next);
    stepWorld(w, 4);
    guard += 1;
  }
  check('full round reaches game over', w.state === 'over', w.state);
  check('full round ends inside the guard', guard < 300, `guard=${guard}`);
  check('full round finds words', w.correct >= 10, `correct=${w.correct}`);
  check('full round finishes families', w.familiesDone >= 1, `families=${w.familiesDone}`);
  check('full round scores', w.score > 100, `score=${w.score}`);
}

console.log(`SIM: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
