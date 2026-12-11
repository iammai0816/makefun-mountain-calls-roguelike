// When the Mountain Calls — the game itself: one @ crosses nine seeded
// regions, one keyboard turn at a time, and the pass changes on the way back.
import { MAP_W, MAP_H, REGIONS, GEAR_SLOTS, PLAYER_MAX_HP, GEAR, FOES, INTENTS, QUESTS } from './config.js';
import { RNG } from './random.js';
import { genRegion, genPass, regionPlan } from './world.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { buildShotState } from './shots.js';

export class Game {
  constructor(seed) {
    this.newGame(seed);
  }

  newGame(seed) {
    this.seed = seed >>> 0 || 1;
    this.pass = genPass(this.seed);
    this.region = 1;
    this.regionData = genRegion(this.seed, 1, regionPlan(this.pass, 1, false));
    this.player = {
      x: this.regionData.gateUpPos.x,
      y: this.regionData.gateUpPos.y,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      gear: [],
    };
    // Start beside the up-gate (region 1 has no up-gate; start in room 1).
    this.player.x = this.regionData.rooms[0].cx;
    this.player.y = this.regionData.rooms[0].cy;
    this.turns = 0;
    this.regionsCrossed = 1;
    this.questDone = false;
    this.changedRegions = new Set();
    this.mode = 'title';
    this.encounter = null;
    this.banner = null;
    this.deathCause = null;
    this.log = [
      `Seed ${this.seed}. Quest: ${this.pass.quest.name}.`,
      this.pass.clue,
      'Press any key to set out.',
    ];
  }

  begin() {
    if (this.mode === 'title') {
      this.mode = 'play';
      this.logPush('You step onto the mountain road.');
    }
  }

  hasGear(kind) {
    return this.player.gear.includes(kind);
  }

  logPush(text) {
    this.log.push(text);
  }

  tileAt(x, y) {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
    return this.regionData.tiles[y][x];
  }

  foeAt(x, y) {
    return this.regionData.foes.find((f) => f.x === x && f.y === y);
  }

  // ---- movement -----------------------------------------------------------

  move(dx, dy) {
    if (this.mode !== 'play') return;
    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    const tile = this.tileAt(nx, ny);
    if (tile === '#') {
      this.logPush('Rock. The mountain says no.');
      this.endTurn();
      return;
    }
    const foe = this.foeAt(nx, ny);
    if (foe) {
      this.startEncounter(foe);
      return;
    }
    if (tile === '\u2248') {
      if (!this.hasGear('rope')) {
        this.logPush('A chasm. You need a rope to cross.');
        this.endTurn();
        return;
      }
      this.logPush('You rope across the chasm.');
    }
    if (tile === '*') {
      if (!this.hasGear('crampons')) {
        this.logPush('Ice! You slip and lose your footing. (-1 HP)');
        this.hurt(1, 'You slipped on the ice fields and never got up.');
        this.endTurn();
        return;
      }
    }
    if (tile === '>') {
      this.enterRegion(this.region + 1, 'down');
      return;
    }
    if (tile === '<') {
      this.enterRegion(this.region - 1, 'up');
      return;
    }
    if (tile === '\u2666') {
      this.resolveQuest('relic', nx, ny);
      return;
    }
    if (tile === '\u2229') {
      this.resolveQuest('shrine', nx, ny);
      return;
    }
    this.player.x = nx;
    this.player.y = ny;
    this.endTurn();
  }

  waitTurn() {
    this.logPush('You catch your breath. The mountain waits.');
    this.endTurn();
  }

  takeGear() {
    if (this.mode !== 'play') return;
    const item = this.regionData.items.find(
      (it) => it.x === this.player.x && it.y === this.player.y,
    );
    if (!item) {
      this.logPush('Nothing to take here.');
      return;
    }
    if (this.player.gear.length >= GEAR_SLOTS && item.gear !== 'rations') {
      const dropped = this.player.gear.shift();
      this.logPush(`Your pack holds ${GEAR_SLOTS}. You drop the ${GEAR[dropped].name} for the ${GEAR[item.gear].name}.`);
    } else if (item.gear === 'rations' && this.player.gear.includes('rations')) {
      this.logPush('You already carry rations. You eat them now. (+2 HP)');
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
    } else {
      this.player.gear.push(item.gear);
      this.logPush(`Taken: ${GEAR[item.gear].name} — ${GEAR[item.gear].desc}.`);
    }
    this.regionData.items = this.regionData.items.filter((it) => it !== item);
    this.endTurn();
  }

  // ---- regions ------------------------------------------------------------

  enterRegion(next, dir) {
    if (next < 1) {
      this.logPush('The road home ends here. The mountain is behind you.');
      return;
    }
    if (next > REGIONS) {
      this.logPush('Beyond Region 9 there is only sky.');
      return;
    }
    const goingDown = dir === 'down';
    const returning = this.questDone && next < this.region;
    const changed = returning && !this.changedRegions.has(next);
    this.region = next;
    this.regionsCrossed = Math.max(this.regionsCrossed, next);
    this.regionData = genRegion(this.seed, next, regionPlan(this.pass, next, changed));
    if (changed) {
      this.changedRegions.add(next);
      this.banner = 'THE PASS HAS CHANGED — rockfall seals the old road. Find the detour.';
      this.logPush('Rockfall! The road you came by is gone. The pass has changed.');
      setTimeout(() => { this.banner = null; }, 6000);
    } else if (returning) {
      this.logPush(`Region ${next} — the changed pass. The way back is not the way in.`);
    } else {
      this.logPush(`Region ${next} of ${REGIONS}. ${this.regionData.dark ? 'The deep is dark here.' : ''}`);
    }
    // Arrive at the gate you came through.
    const gate = goingDown ? this.regionData.gateUpPos : this.regionData.gateDownPos;
    this.player.x = gate.x;
    this.player.y = gate.y;
    if (next === 1 && this.questDone && dir === 'up') {
      this.mode = 'won';
      this.logPush('You came down the mountain. The quest is done.');
      return;
    }
    this.endTurn();
  }

  // ---- encounters ---------------------------------------------------------

  startEncounter(foe) {
    const rng = new RNG(this.seed * 31 + this.turns * 7 + foe.x * 3 + foe.y);
    const intent = rng.pick(INTENTS);
    foe.intent = intent;
    this.encounter = { foe, intent };
    this.mode = 'encounter';
    this.logPush(`A ${foe.name} bars the way! It ${intent.text}.`);
  }

  answerEncounter(choice) {
    const { foe, intent } = this.encounter;
    const rng = new RNG(this.seed * 17 + this.turns * 13 + choice * 5);
    const hasBlade = this.hasGear('blade');
    const hasRations = this.hasGear('rations');
    let outcome = '';
    if (choice === 1) {
      // Strike: strong with a blade, risky bare-handed.
      const dmg = hasBlade ? 3 : 1;
      foe.hp -= dmg;
      if (foe.hp <= 0) {
        outcome = `You strike${hasBlade ? ' with the blade' : ' bare-handed'} — the ${foe.name} falls.`;
        this.removeFoe(foe);
      } else {
        const hurt = intent.id === 'lunge' ? foe.dmg : 1;
        this.hurt(hurt, `The ${foe.name} tore you down.`);
        outcome = `You strike for ${dmg}. The ${foe.name} answers (${foe.hp} HP left) — it ${intent.id === 'lunge' ? 'lunges' : 'swipes'} back. (-${hurt} HP)`;
      }
    } else if (choice === 2) {
      // Sidestep: beats a lunge, loses to a feint.
      if (intent.id === 'lunge' || intent.id === 'stalk') {
        foe.hp -= 1;
        outcome = `You sidestep the ${intent.id} — the ${foe.name} stumbles past you. (-1 HP to it)`;
        if (foe.hp <= 0) {
          outcome += ' It does not get up.';
          this.removeFoe(foe);
        }
      } else {
        this.hurt(1, `The ${foe.name} caught you mid-feint.`);
        outcome = 'You step the wrong way — the feint was high, the swipe low. (-1 HP)';
      }
    } else if (choice === 3) {
      if (!hasRations) {
        outcome = 'You have no rations to toss. The foe waits.';
      } else {
        this.player.gear = this.player.gear.filter((g) => g !== 'rations');
        foe.hp -= 2;
        outcome = `You toss rations. The ${foe.name} eats, and forgets you for a turn. (-2 HP to it)`;
        if (foe.hp <= 0) {
          outcome += ' It wanders off, fed.';
          this.removeFoe(foe);
        }
      }
    } else {
      // Fall back: safe, but the foe holds the ground.
      const dx = Math.sign(this.player.x - foe.x);
      const dy = Math.sign(this.player.y - foe.y);
      const nx = this.player.x + dx;
      const ny = this.player.y + dy;
      if (this.tileAt(nx, ny) !== '#' && !this.foeAt(nx, ny)) {
        this.player.x = nx;
        this.player.y = ny;
      }
      outcome = `You fall back. The ${foe.name} holds the ground — but you are whole.`;
    }
    this.logPush(outcome);
    this.encounter = null;
    if (this.mode === 'encounter') this.mode = 'play';
    this.endTurn();
  }

  removeFoe(foe) {
    this.regionData.foes = this.regionData.foes.filter((f) => f !== foe);
    this.checkBeastSlain(foe);
  }

  // ---- quest --------------------------------------------------------------

  resolveQuest(kind, x, y) {
    const quest = this.pass.quest;
    if (quest.target === 'relic' && kind === 'relic') {
      this.player.x = x;
      this.player.y = y;
      this.regionData.tiles[y][x] = '.';
      this.questDone = true;
      this.logPush(quest.done);
      this.logPush('The pass stirs behind you. Head back to Region 1.');
      this.endTurn();
      return;
    }
    if (quest.target === 'shrine' && kind === 'shrine') {
      if (!this.hasGear('ward')) {
        this.logPush('The shrine hums with the curse. You need a ward charm.');
        this.endTurn();
        return;
      }
      this.player.x = x;
      this.player.y = y;
      this.regionData.tiles[y][x] = '.';
      this.questDone = true;
      this.logPush(quest.done);
      this.logPush('The pass stirs behind you. Head back to Region 1.');
      this.endTurn();
      return;
    }
    this.logPush('That is not your quest. The mountain watches.');
    this.endTurn();
  }

  // The beast is a foe: slaying it in an encounter settles the quest.
  checkBeastSlain(foe) {
    if (this.pass.quest.target === 'beast' && foe.kind === 'beast') {
      this.questDone = true;
      this.logPush(this.pass.quest.done);
      this.logPush('The pass stirs behind you. Head back to Region 1.');
    }
  }

  hurt(n, cause) {
    this.player.hp -= n;
    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.mode = 'dead';
      this.deathCause = cause;
      this.logPush('You fall. The mountain keeps you.');
    }
  }

  // ---- turns --------------------------------------------------------------

  endTurn() {
    if (this.mode === 'dead' || this.mode === 'won') return;
    this.turns++;
    // Foes shuffle one step toward you when close.
    const rng = new RNG(this.seed * 7 + this.turns * 11);
    for (const foe of this.regionData.foes) {
      const d = Math.abs(foe.x - this.player.x) + Math.abs(foe.y - this.player.y);
      if (d > 1 && d <= 7) {
        const dx = Math.sign(this.player.x - foe.x);
        const dy = Math.sign(this.player.y - foe.y);
        const nx = foe.x + (rng.chance(0.7) ? dx : 0);
        const ny = foe.y + (rng.chance(0.7) ? dy : 0);
        if (this.tileAt(nx, ny) !== '#' && !this.foeAt(nx, ny) && !(nx === this.player.x && ny === this.player.y)) {
          foe.x = nx;
          foe.y = ny;
        }
      }
    }
    if (this.banner && this.turns % 3 === 0) this.banner = null;
  }

  draw() {
    return render(this);
  }
}

// ---- boot -----------------------------------------------------------------

function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1 + Math.floor(Math.random() * 99999);
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = seedFromUrl();
  const game = new Game(seed);
  const screen = document.getElementById('screen');
  const status = document.getElementById('status');
  const paint = () => {
    screen.innerHTML = game.draw();
    status.textContent = `Region ${game.region} of ${REGIONS}. HP ${game.player.hp}. ${game.pass.quest.name}. ${game.log[game.log.length - 1] || ''}`;
  };
  if (shot) {
    buildShotState(game, shot);
    paint();
    return;
  }
  bindInput(game, paint);
  paint();
}

boot();
