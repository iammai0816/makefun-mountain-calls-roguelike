// When the Mountain Calls — configuration: screen geometry, gear, quests, foes.
// Original work for the make.fun bounty "When the Mountain Calls: The ASCII Roguelike".

// The screen is one fixed grid of characters, 120 wide by 40 tall, rendered
// into a <pre>. The map sits left, the panel right, the log along the bottom.
export const VIEW_COLS = 120;
export const VIEW_ROWS = 40;
export const MAP_X = 1;
export const MAP_Y = 2;
export const MAP_W = 76;
export const MAP_H = 34;
export const PANEL_X = 79;
export const PANEL_W = 40;
export const LOG_Y = 37;
export const LOG_LINES = 3;

export const REGIONS = 9;
export const GEAR_SLOTS = 3;
export const PLAYER_MAX_HP = 10;

// Gear: each piece opens one kind of danger. You carry three, so every
// loadout is a bet about what the pass will throw at you next.
export const GEAR = {
  lantern: { glyph: 'L', name: 'Lantern', short: 'Lantern', desc: 'lights the dark deep (regions 6-9)' },
  rope: { glyph: 'R', name: 'Rope', short: 'Rope', desc: 'crosses chasms and fallen bridges' },
  ward: { glyph: 'W', name: 'Ward charm', short: 'Ward', desc: 'breaks curses at the shrine' },
  blade: { glyph: 'B', name: 'Blade', short: 'Blade', desc: 'slays the beast of the pass' },
  crampons: { glyph: 'C', name: 'Crampons', short: 'Crampons', desc: 'grip the ice fields' },
  rations: { glyph: 'F', name: 'Rations', short: 'Rations', desc: 'lure a foe, or eat to mend 2 HP' },
};

// One seed sets one quest. The clue is always true and always names the
// region where the quest waits, so the map reads at a glance.
export const QUESTS = [
  {
    id: 'relic',
    name: 'Recover the relic',
    target: 'relic',
    targetGlyph: '\u2666',
    targetName: 'the Sunken Relic',
    clue: (n) => `The relic sleeps in Region ${n}, past the rope bridge.`,
    need: 'rope',
    done: 'The relic is yours. The mountain lets you go — if the pass agrees.',
  },
  {
    id: 'curse',
    name: 'Break the curse',
    target: 'shrine',
    targetGlyph: '\u2229',
    targetName: 'the Cursed Shrine',
    clue: (n) => `The shrine stands in Region ${n}. Bring a ward charm.`,
    need: 'ward',
    done: 'The curse breaks like ice in spring. The pass stirs behind you.',
  },
  {
    id: 'beast',
    name: 'Drive out the beast',
    target: 'beast',
    targetGlyph: 'B',
    targetName: 'the Beast of the Pass',
    clue: (n) => `The beast dens in Region ${n}. Bring a blade — and nerve.`,
    need: 'blade',
    done: 'The beast is driven out. The pass stirs behind you.',
  },
];

// Ordinary foes. Each one telegraphs its next move, so every encounter is a
// choice, not a coin flip: strike, sidestep, lure, or fall back.
export const FOES = {
  wolf: { glyph: 'w', name: 'Wolf', hp: 3, dmg: 2, color: '#e5a25c' },
  goblin: { glyph: 'g', name: 'Goblin', hp: 2, dmg: 1, color: '#7ee787' },
  spirit: { glyph: 's', name: 'Pale Spirit', hp: 4, dmg: 2, color: '#a5d6ff' },
  beast: { glyph: 'B', name: 'Beast of the Pass', hp: 8, dmg: 3, color: '#ff7b72' },
};

export const INTENTS = [
  { id: 'lunge', text: 'circles left — it will LUNGE next turn' },
  { id: 'feint', text: 'feints high — it will SWIPE low next turn' },
  { id: 'stalk', text: 'stalks closer — it will PIN you next turn' },
];

// Tile glyphs and their colours on the map.
export const TILES = {
  '#': { name: 'rock', color: '#6e7681' },
  '.': { name: 'floor', color: '#484f58' },
  '>': { name: 'gate down', color: '#e3b341' },
  '<': { name: 'gate up', color: '#e3b341' },
  '\u2248': { name: 'chasm', color: '#58a6ff' },
  '=': { name: 'bridge', color: '#d29922' },
  '\u2229': { name: 'shrine', color: '#d2a8ff' },
  '\u2666': { name: 'relic', color: '#ffd866' },
  '*': { name: 'ice', color: '#a5d6ff' },
  ',': { name: 'grass', color: '#3fb950' },
};

export const COLORS = {
  bg: '#0d1117',
  panelBg: '#0d1117',
  text: '#c9d1d9',
  dim: '#8b949e',
  bright: '#f0f6fc',
  gold: '#e3b341',
  red: '#ff7b72',
  green: '#3fb950',
  blue: '#58a6ff',
  purple: '#d2a8ff',
  player: '#ffd866',
  border: '#30363d',
};
