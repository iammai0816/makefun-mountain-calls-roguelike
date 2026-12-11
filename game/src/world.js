// World generation for When the Mountain Calls: nine seeded regions, one
// quest per seed, and a pass that changes on the way back.
import { MAP_W, MAP_H, REGIONS, GEAR, QUESTS, FOES } from './config.js';
import { RNG } from './random.js';

// ---- region map -----------------------------------------------------------

function emptyTiles() {
  return Array.from({ length: MAP_H }, () => new Array(MAP_W).fill('#'));
}

function carveRoom(tiles, x, y, w, h) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      if (i > 0 && j > 0 && i < MAP_W - 1 && j < MAP_H - 1) tiles[j][i] = '.';
    }
  }
}

function carveCorridor(tiles, x0, y0, x1, y1, rng) {
  let x = x0;
  let y = y0;
  const horizFirst = rng.chance(0.5);
  const hStep = () => {
    while (x !== x1) {
      tiles[y][x] = '.';
      x += Math.sign(x1 - x);
    }
  };
  const vStep = () => {
    while (y !== y1) {
      tiles[y][x] = '.';
      y += Math.sign(y1 - y);
    }
  };
  if (horizFirst) { hStep(); vStep(); } else { vStep(); hStep(); }
  tiles[y][x] = '.';
}

function openFloor(tiles, rng) {
  for (let tries = 0; tries < 400; tries++) {
    const x = rng.int(1, MAP_W - 2);
    const y = rng.int(1, MAP_H - 2);
    if (tiles[y][x] === '.') return { x, y };
  }
  return { x: 2, y: 2 };
}

// Build one region. `plan` names what this region must hold: its gear,
// its hazard, whether the quest target waits here, and whether the map is
// the changed (return-journey) version of a region already crossed.
export function genRegion(seed, region, plan) {
  const rng = new RNG(seed * 1000 + region * 77 + (plan.changed ? 5000 : 0));
  const tiles = emptyTiles();
  const rooms = [];
  const roomCount = rng.int(5, 7);
  for (let n = 0; n < roomCount; n++) {
    const w = rng.int(8, 16);
    const h = rng.int(5, 9);
    const x = rng.int(2, MAP_W - w - 3);
    const y = rng.int(2, MAP_H - h - 3);
    carveRoom(tiles, x, y, w, h);
    rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
  }
  for (let i = 1; i < rooms.length; i++) {
    carveCorridor(tiles, rooms[i - 1].cx, rooms[i - 1].cy, rooms[i].cx, rooms[i].cy, rng);
  }

  const gateUp = rooms[0];
  const gateDown = rooms[rooms.length - 1];
  const gateUpPos = { x: gateUp.cx, y: gateUp.cy };
  const gateDownPos = { x: gateDown.cx, y: gateDown.cy };
  if (region > 1) tiles[gateUpPos.y][gateUpPos.x] = '<';
  if (region < REGIONS) tiles[gateDownPos.y][gateDownPos.x] = '>';

  // Hazards. A chasm cuts one corridor with a bridge; ice fields slow the
  // careless; a shrine waits where the curse lives.
  const hazards = [];
  if (plan.hazard === 'chasm') {
    const mid = rooms[Math.floor(rooms.length / 2)];
    for (let i = mid.x + 1; i < mid.x + mid.w - 1; i++) {
      if (tiles[mid.cy][i] === '.') tiles[mid.cy][i] = '\u2248';
    }
    const bx = mid.x + Math.floor(mid.w / 2);
    tiles[mid.cy][bx] = '=';
    hazards.push({ kind: 'chasm', x: bx, y: mid.cy, need: 'rope' });
  }
  if (plan.hazard === 'ice') {
    const r = rng.pick(rooms);
    for (let j = r.y; j < r.y + r.h; j++) {
      for (let i = r.x; i < r.x + r.w; i++) {
        if (tiles[j][i] === '.') tiles[j][i] = '*';
      }
    }
    hazards.push({ kind: 'ice', x: r.cx, y: r.cy, need: 'crampons' });
  }

  // The changed pass: rockfall seals the old road and a detour is carved.
  if (plan.changed) {
    const sealed = rooms[rng.int(0, rooms.length - 1)];
    for (let j = sealed.y; j < sealed.y + sealed.h; j++) {
      for (let i = sealed.x; i < sealed.x + sealed.w; i++) {
        if (tiles[j][i] === '.') tiles[j][i] = '#';
      }
    }
    // A fresh detour room, dug around the fall.
    const dx = rng.int(2, MAP_W - 14);
    const dy = rng.int(2, MAP_H - 8);
    carveRoom(tiles, dx, dy, 10, 5);
    carveCorridor(tiles, dx + 5, dy + 2, rooms[0].cx, rooms[0].cy, rng);
    carveCorridor(tiles, dx + 5, dy + 2, rooms[rooms.length - 1].cx, rooms[rooms.length - 1].cy, rng);
    tiles[gateUpPos.y][gateUpPos.x] = '<';
    tiles[gateDownPos.y][gateDownPos.x] = '>';
  }

  // Gear lying in the region, one piece per plan (plus rations scattered).
  const items = [];
  if (plan.gear) {
    const p = openFloor(tiles, rng);
    items.push({ kind: 'gear', gear: plan.gear, x: p.x, y: p.y, glyph: GEAR[plan.gear].glyph });
  }
  const rationCount = rng.int(1, 2);
  for (let i = 0; i < rationCount; i++) {
    const p = openFloor(tiles, rng);
    items.push({ kind: 'gear', gear: 'rations', x: p.x, y: p.y, glyph: 'F' });
  }

  // Foes. The changed pass is meaner: two extra foes move in.
  const foes = [];
  const foeCount = rng.int(3, 5) + (plan.changed ? 2 : 0);
  const foeKinds = region >= 7 ? ['wolf', 'spirit', 'goblin'] : region >= 4 ? ['wolf', 'goblin'] : ['goblin', 'wolf'];
  for (let i = 0; i < foeCount; i++) {
    const p = openFloor(tiles, rng);
    const kind = rng.pick(foeKinds);
    foes.push({ kind, ...FOES[kind], x: p.x, y: p.y, hp: FOES[kind].hp, intent: null });
  }

  // The quest target waits in its region.
  let target = null;
  if (plan.quest) {
    const p = openFloor(tiles, rng);
    if (plan.quest.target === 'shrine') {
      tiles[p.y][p.x] = '\u2229';
      target = { kind: 'shrine', x: p.x, y: p.y };
    } else if (plan.quest.target === 'relic') {
      tiles[p.y][p.x] = '\u2666';
      target = { kind: 'relic', x: p.x, y: p.y };
    } else {
      foes.push({ kind: 'beast', ...FOES.beast, x: p.x, y: p.y, hp: FOES.beast.hp, intent: null });
      target = { kind: 'beast', x: p.x, y: p.y };
    }
  }

  return {
    region, tiles, rooms, gateUpPos, gateDownPos, items, foes, hazards, target,
    dark: region >= 6,
    changed: !!plan.changed,
  };
}

// ---- the whole pass -------------------------------------------------------

// One seed sets one quest and deals the gear along the road so that the
// piece a danger needs is always found before the danger itself.
export function genPass(seed) {
  const rng = new RNG(seed);
  const quest = rng.pick(QUESTS);
  const questRegion = rng.int(6, 9);
  const clue = quest.clue(questRegion);

  // Gear road: lantern early (the deep is dark), then rope, crampons, ward,
  // blade, each before the region that needs it.
  const gearRoad = [
    { region: 1, gear: 'lantern', hazard: null },
    { region: 2, gear: 'rope', hazard: 'chasm' },
    { region: 3, gear: 'crampons', hazard: 'ice' },
    { region: 4, gear: 'ward', hazard: null },
    { region: 5, gear: 'blade', hazard: 'chasm' },
  ];
  const plans = {};
  for (let r = 1; r <= REGIONS; r++) {
    plans[r] = { gear: null, hazard: null, quest: null, changed: false };
  }
  for (const step of gearRoad) {
    plans[step.region].gear = step.gear;
    plans[step.region].hazard = step.hazard;
  }
  // The quest's own gear must be on the road before the quest region.
  const needRegion = Math.min(questRegion - 1, 5);
  if (!Object.values(plans).some((p) => p.gear === quest.need)) {
    plans[needRegion].gear = quest.need;
  }
  plans[questRegion].quest = quest;
  return { quest, questRegion, clue, plans };
}

export function regionPlan(pass, region, changed) {
  const p = pass.plans[region];
  return { gear: p.gear, hazard: p.hazard, quest: p.quest, changed: !!changed };
}
