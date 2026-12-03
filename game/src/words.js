// Rhyme Riot — the rhyme families. Each family is a sound, not a spelling:
// every word in it rhymes with the target word. `words` are the playable
// rhymes (the target itself is the prompt, never an answer); `star` is the
// family's longest word and scores double. All words are common English.
export const FAMILIES = [
  { sound: '-IGHT', target: 'LIGHT', star: 'DELIGHT', words: ['NIGHT', 'BRIGHT', 'RIGHT', 'FLIGHT', 'SIGHT', 'TIGHT', 'MIGHT', 'WHITE', 'FRIGHT', 'DELIGHT', 'SLIGHT', 'KNIGHT'] },
  { sound: '-AY', target: 'PLAY', star: 'DELAY', words: ['DAY', 'STAY', 'WAY', 'GRAY', 'PRAY', 'TRAY', 'SWAY', 'CLAY', 'SPRAY', 'DELAY', 'AWAY', 'TODAY'] },
  { sound: '-OON', target: 'MOON', star: 'BALLOON', words: ['SOON', 'SPOON', 'NOON', 'BALLOON', 'CARTOON', 'COCOON', 'TYPHOON', 'MONSOON', 'PRUNE', 'DUNE', 'AFTERNOON', 'LAGOON'] },
  { sound: '-EAR', target: 'BEAR', star: 'NIGHTMARE', words: ['PEAR', 'HAIR', 'CHAIR', 'FAIR', 'CARE', 'SHARE', 'DARE', 'STARE', 'RARE', 'SQUARE', 'AWARE', 'NIGHTMARE'] },
  { sound: '-ALL', target: 'BALL', star: 'WATERFALL', words: ['FALL', 'CALL', 'TALL', 'WALL', 'SMALL', 'HALL', 'MALL', 'INSTALL', 'WATERFALL', 'RECALL', 'OVERALL', 'FOOTBALL'] },
  { sound: '-EAM', target: 'DREAM', star: 'SUPREME', words: ['STEAM', 'TEAM', 'BEAM', 'CREAM', 'STREAM', 'SCREAM', 'GLEAM', 'SEAM', 'SUPREME', 'DAYDREAM', 'UPSTREAM', 'SUNBEAM'] },
  { sound: '-ING', target: 'SING', star: 'MORNING', words: ['RING', 'KING', 'WING', 'SPRING', 'SWING', 'THING', 'BRING', 'STING', 'STRING', 'MORNING', 'EVENING', 'WEDDING'] },
  { sound: '-OP', target: 'TOP', star: 'LOLLIPOP', words: ['HOP', 'STOP', 'SHOP', 'DROP', 'CROP', 'FLOP', 'LAPTOP', 'DESKTOP', 'NONSTOP', 'WORKSHOP', 'LOLLIPOP', 'TEARDROP'] },
  { sound: '-AR', target: 'CAR', star: 'SUPERSTAR', words: ['STAR', 'FAR', 'BAR', 'JAR', 'GUITAR', 'SUPERSTAR', 'AVATAR', 'BAZAAR', 'CAVIAR', 'RADAR', 'CIGAR', 'JAGUAR'] },
  { sound: '-EE', target: 'TREE', star: 'GUARANTEE', words: ['SEE', 'FREE', 'BEE', 'KNEE', 'THREE', 'AGREE', 'DEGREE', 'REFEREE', 'NOMINEE', 'GUARANTEE', 'JUBILEE', 'PEDIGREE'] },
  { sound: '-OW', target: 'COW', star: 'RAINBOW', words: ['NOW', 'HOW', 'WOW', 'PLOW', 'TOWEL', 'FLOWER', 'SHOWER', 'POWDER', 'TOWER', 'ALLOW', 'RAINBOW', 'EYEBROW'] },
  { sound: '-IP', target: 'SHIP', star: 'FRIENDSHIP', words: ['TIP', 'LIP', 'DRIP', 'FLIP', 'CLIP', 'SLIP', 'TRIP', 'GRIP', 'EQUIP', 'FRIENDSHIP', 'MEMBERSHIP', 'INTERNSHIP'] },
  { sound: '-UG', target: 'BUG', star: 'LADYBUG', words: ['HUG', 'RUG', 'MUG', 'TUG', 'PLUG', 'SLUG', 'SHRUG', 'UNPLUG', 'LADYBUG', 'DEBUG', 'EARPLUG', 'THUG'] },
  { sound: '-EST', target: 'BEST', star: 'CONTEST', words: ['NEST', 'TEST', 'WEST', 'CHEST', 'REST', 'GUEST', 'CONTEST', 'PROTEST', 'SUGGEST', 'FOREST', 'DIGEST', 'INVEST'] },
  { sound: '-AND', target: 'SAND', star: 'UNDERSTAND', words: ['HAND', 'LAND', 'BAND', 'GRAND', 'STAND', 'BRAND', 'DEMAND', 'EXPAND', 'UNDERSTAND', 'WONDERLAND', 'MAINLAND', 'QUICKSAND'] },
];

// Fast lookup: word -> its family index. Built once, never mutated.
const BY_WORD = new Map();
for (let i = 0; i < FAMILIES.length; i += 1) {
  for (const word of FAMILIES[i].words) BY_WORD.set(word, i);
}

/** The family a word belongs to, or -1 when it is not a playable rhyme. */
export function familyOf(word) {
  const hit = BY_WORD.get(word);
  return hit === undefined ? -1 : hit;
}

/** True when `word` is a playable rhyme of the family at `familyIndex`. */
export function rhymesWith(word, familyIndex) {
  return familyOf(word) === familyIndex;
}
