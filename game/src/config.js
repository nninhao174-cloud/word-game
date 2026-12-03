// Rhyme Riot — tuning and layout constants. One place for every number the
// rules and the screen depend on, so a balance change never hides in logic.
export const GAME = {
  title: 'RHYME RIOT',
  tagline: 'Words that SOUND alike win',
  startSeconds: 90,
  maxSeconds: 99,
  bonusSeconds: 3,
  wrongPenaltySeconds: 5,
  familyGoal: 5,
  familyBonus: 25,
  starMultiplier: 2,
  // Chain multiplier steps: chain 0-3 -> x1, 4-7 -> x2, 8-11 -> x3, 12+ -> x4.
  chainStep: 4,
  chainMax: 4,
};

export const SCORE = {
  base: 10,
  perExtraLetter: 5,
};

// Logical stage the renderer lays out; the canvas scales to the window.
export const STAGE = { width: 1280, height: 800 };

// On-screen keyboard rows (mouse play; physical keyboard works too).
export const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
