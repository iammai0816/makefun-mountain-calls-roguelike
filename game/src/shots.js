// Scripted states for the entry's screenshots: ?shot=start|play|return|end
// with ?seed=1. Each one is built from the real game code, so the shots are
// true captures of the game, not mock-ups.
import { FOES, INTENTS } from './config.js';
import { RNG } from './random.js';
import { genRegion, regionPlan } from './world.js';

function floorNear(regionData, cx, cy) {
  // A floor tile at or near (cx, cy), scanning outward.
  for (let r = 0; r < 8; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (regionData.tiles[y] && regionData.tiles[y][x] === '.') return { x, y };
      }
    }
  }
  return { x: cx, y: cy };
}

export function buildShotState(game, shot) {
  const seed = game.seed;
  if (shot === 'start') {
    // Title screen over a fresh Region 1, quest and clue on show.
    game.mode = 'title';
    game.player.gear = [];
    return;
  }

  if (shot === 'play') {
    // An ordinary encounter, mid-choice: a wolf bars the way, its intent
    // telegraphed, four answers on the panel, gear and quest legible.
    game.mode = 'play';
    game.region = 3;
    game.regionData = genRegion(seed, 3, regionPlan(game.pass, 3, false));
    const room = game.regionData.rooms[1];
    const spot = floorNear(game.regionData, room.cx, room.cy);
    game.player.x = spot.x;
    game.player.y = spot.y;
    game.player.hp = 8;
    game.player.gear = ['lantern', 'rope', 'rations'];
    game.turns = 47;
    game.regionsCrossed = 3;
    game.regionData.foes = [];
    const wolf = { kind: 'wolf', ...FOES.wolf, x: spot.x + 1, y: spot.y, hp: FOES.wolf.hp, intent: null };
    game.regionData.foes.push(wolf);
    const rng = new RNG(seed * 31 + game.turns * 7 + wolf.x * 3 + wolf.y);
    const intent = rng.pick(INTENTS);
    wolf.intent = intent;
    game.encounter = { foe: wolf, intent };
    game.mode = 'encounter';
    game.log = [
      'Region 3 of 9. The trail narrows between the stones.',
      'You took the Rope in Region 2 — the chasm is behind you.',
      `A Wolf bars the way! It ${intent.text}.`,
    ];
    return;
  }

  if (shot === 'return') {
    // The way back: the quest is done, the pass has changed, rockfall seals
    // the old road and a detour is cut around it.
    game.mode = 'play';
    game.questDone = true;
    game.region = 5;
    game.regionData = genRegion(seed, 5, regionPlan(game.pass, 5, true));
    game.changedRegions.add(5);
    const room = game.regionData.rooms[0];
    const spot = floorNear(game.regionData, room.cx, room.cy);
    game.player.x = spot.x;
    game.player.y = spot.y;
    game.player.hp = 6;
    game.player.gear = ['lantern', 'rope', 'blade'];
    game.turns = 132;
    game.regionsCrossed = 7;
    game.banner = 'THE PASS HAS CHANGED — rockfall seals the old road. Find the detour.';
    game.log = [
      'Quest done. The mountain lets you go — if the pass agrees.',
      'Rockfall! The road you came by is gone. The pass has changed.',
      'A fresh detour is cut around the fall. The deep is dark ahead.',
    ];
    return;
  }

  if (shot === 'end') {
    // The run's end: quest done, back down in Region 1, outcome and credits.
    game.mode = 'won';
    game.questDone = true;
    game.region = 1;
    game.regionData = genRegion(seed, 1, regionPlan(game.pass, 1, false));
    const room = game.regionData.rooms[0];
    game.player.x = room.cx;
    game.player.y = room.cy;
    game.player.hp = 4;
    game.player.gear = ['lantern', 'rope', 'blade'];
    game.turns = 214;
    game.regionsCrossed = 9;
    game.log = [
      'You came down the mountain. The quest is done.',
      'Regions crossed: 9. Turns: 214.',
      'Press R to climb again.',
    ];
    return;
  }

  // Unknown shot: just play.
  game.mode = 'play';
}
