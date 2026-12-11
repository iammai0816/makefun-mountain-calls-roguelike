// Rendering for When the Mountain Calls: the whole game is one fixed grid
// of characters, drawn into a <pre> with coloured spans.
import {
  VIEW_COLS, VIEW_ROWS, MAP_X, MAP_Y, MAP_W, MAP_H, PANEL_X, PANEL_W,
  LOG_Y, LOG_LINES, TILES, COLORS, GEAR, REGIONS,
} from './config.js';

// A screen cell: one character, one foreground colour.
function blankScreen() {
  return Array.from({ length: VIEW_ROWS }, () =>
    Array.from({ length: VIEW_COLS }, () => ({ ch: ' ', fg: COLORS.text })));
}

function put(screen, x, y, text, fg = COLORS.text) {
  if (y < 0 || y >= VIEW_ROWS) return;
  for (let i = 0; i < text.length; i++) {
    const cx = x + i;
    if (cx < 0 || cx >= VIEW_COLS) break;
    screen[y][cx] = { ch: text[i], fg };
  }
}

function putCentered(screen, y, text, fg = COLORS.text) {
  put(screen, Math.max(0, Math.floor((VIEW_COLS - text.length) / 2)), y, text, fg);
}

function hline(screen, y, x0, x1, ch = '\u2500') {
  for (let x = x0; x <= x1; x++) put(screen, x, y, ch, COLORS.border);
}

function panelLine(screen, row, label, value, valueFg = COLORS.text) {
  put(screen, PANEL_X, row, label, COLORS.dim);
  put(screen, PANEL_X + label.length, row, value, valueFg);
}

function screenToHtml(screen) {
  const rows = [];
  for (const row of screen) {
    let html = '';
    let run = null;
    for (const cell of row) {
      if (run && run.fg === cell.fg) {
        run.text += cell.ch === '<' ? '&lt;' : cell.ch === '>' ? '&gt;' : cell.ch === '&' ? '&amp;' : cell.ch;
      } else {
        if (run) html += `<span style="color:${run.fg}">${run.text}</span>`;
        run = { fg: cell.fg, text: cell.ch === '<' ? '&lt;' : cell.ch === '>' ? '&gt;' : cell.ch === '&' ? '&amp;' : cell.ch };
      }
    }
    if (run) html += `<span style="color:${run.fg}">${run.text}</span>`;
    rows.push(html);
  }
  return rows.join('\n');
}

// Distance used for the dark-deep fog: without a lantern you see 5 tiles.
function lightRadius(game) {
  if (!game.regionData.dark) return 99;
  return game.hasGear('lantern') ? 10 : 5;
}

export function render(game) {
  const screen = blankScreen();
  const region = game.regionData;

  // Header.
  put(screen, 1, 0, 'WHEN THE MOUNTAIN CALLS', COLORS.gold);
  put(screen, 30, 0, 'an ASCII roguelike  ·  nine regions, one @, one way back', COLORS.dim);
  const seedText = `SEED ${game.seed}`;
  put(screen, VIEW_COLS - 1 - seedText.length, 0, seedText, COLORS.dim);
  hline(screen, 1, 0, VIEW_COLS - 1);

  // Map border.
  for (let y = MAP_Y; y < MAP_Y + MAP_H; y++) {
    put(screen, MAP_X - 1, y, '\u2502', COLORS.border);
    put(screen, MAP_X + MAP_W, y, '\u2502', COLORS.border);
  }
  hline(screen, MAP_Y - 1, 0, MAP_X + MAP_W);

  // Map tiles, with fog in the dark deep.
  const radius = lightRadius(game);
  const px = game.player.x;
  const py = game.player.y;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const d = Math.max(Math.abs(x - px), Math.abs(y - py));
      if (d > radius) continue;
      const ch = region.tiles[y][x];
      const tile = TILES[ch] || TILES['.'];
      const dimmed = d > radius - 2 && region.dark;
      put(screen, MAP_X + x, MAP_Y + y, ch, dimmed ? COLORS.dim : tile.color);
    }
  }
  // Items.
  for (const item of region.items) {
    const d = Math.max(Math.abs(item.x - px), Math.abs(item.y - py));
    if (d > radius) continue;
    put(screen, MAP_X + item.x, MAP_Y + item.y, item.glyph, COLORS.green);
  }
  // Foes.
  for (const foe of region.foes) {
    const d = Math.max(Math.abs(foe.x - px), Math.abs(foe.y - py));
    if (d > radius) continue;
    put(screen, MAP_X + foe.x, MAP_Y + foe.y, foe.glyph, foe.color);
  }
  // The adventurer.
  put(screen, MAP_X + px, MAP_Y + py, '@', COLORS.player);

  // Panel divider + panel.
  for (let y = MAP_Y; y < MAP_Y + MAP_H; y++) put(screen, PANEL_X - 1, y, '\u2502', COLORS.border);
  let row = MAP_Y;
  panelLine(screen, row++, 'REGION ', `${game.region} / ${REGIONS}${region.changed ? '  *CHANGED*' : ''}`, region.changed ? COLORS.red : COLORS.bright);
  panelLine(screen, row++, 'QUEST  ', game.pass.quest.name, COLORS.gold);
  row++;
  put(screen, PANEL_X, row++, 'CLUE', COLORS.dim);
  wrapText(screen, PANEL_X, row, PANEL_W, game.pass.clue, COLORS.text);
  row += 2;
  put(screen, PANEL_X, row++, 'GEAR  (carry 3)', COLORS.dim);
  const carried = game.player.gear;
  if (carried.length === 0) put(screen, PANEL_X, row++, '(empty hands)', COLORS.dim);
  for (const g of carried) {
    put(screen, PANEL_X, row, ` ${GEAR[g].glyph} `, COLORS.green);
    put(screen, PANEL_X + 3, row, GEAR[g].name, COLORS.text);
    row++;
  }
  row++;
  const hpBar = '\u2665'.repeat(game.player.hp) + '\u2661'.repeat(Math.max(0, game.player.maxHp - game.player.hp));
  panelLine(screen, row++, 'HP     ', hpBar, game.player.hp <= 3 ? COLORS.red : COLORS.green);
  panelLine(screen, row++, 'TURNS  ', String(game.turns), COLORS.text);
  panelLine(screen, row++, 'FOES   ', String(region.foes.length), COLORS.text);
  if (region.dark && !game.hasGear('lantern')) {
    row++;
    put(screen, PANEL_X, row++, 'THE DEEP IS DARK.', COLORS.red);
    put(screen, PANEL_X, row++, 'You see 5 tiles.', COLORS.dim);
    put(screen, PANEL_X, row++, 'A lantern would help.', COLORS.dim);
  }
  if (game.questDone) {
    row++;
    put(screen, PANEL_X, row++, 'QUEST DONE —', COLORS.green);
    put(screen, PANEL_X, row++, 'head back to', COLORS.green);
    put(screen, PANEL_X, row++, 'Region 1.', COLORS.green);
  }

  // Encounter choices, drawn over the panel's lower half.
  if (game.mode === 'encounter' && game.encounter) {
    const e = game.encounter;
    const y0 = 24;
    hline(screen, y0 - 1, PANEL_X - 1, VIEW_COLS - 1);
    put(screen, PANEL_X, y0, `A ${e.foe.name} bars the way!`, COLORS.red);
    wrapText(screen, PANEL_X, y0 + 1, PANEL_W, `It ${e.intent.text}.`, COLORS.text);
    put(screen, PANEL_X, y0 + 3, 'What do you do?', COLORS.bright);
    put(screen, PANEL_X, y0 + 4, '[1] Strike', COLORS.text);
    put(screen, PANEL_X, y0 + 5, '[2] Sidestep its blow', COLORS.text);
    put(screen, PANEL_X, y0 + 6, '[3] Toss rations', game.hasGear('rations') ? COLORS.text : COLORS.dim);
    put(screen, PANEL_X, y0 + 7, '[4] Fall back', COLORS.text);
    put(screen, PANEL_X, y0 + 9, 'The foe shows its hand first.', COLORS.dim);
    put(screen, PANEL_X, y0 + 10, 'Your answer decides the turn.', COLORS.dim);
  }

  // The changed pass, announced loud — kept inside the map, off the panel.
  if (game.banner) {
    const bx = MAP_X + Math.max(0, Math.floor((MAP_W - game.banner.length) / 2));
    put(screen, bx, MAP_Y + 1, game.banner, COLORS.red);
  }

  // Log.
  hline(screen, LOG_Y - 1, 0, VIEW_COLS - 1);
  const log = game.log.slice(-LOG_LINES);
  log.forEach((line, i) => put(screen, 1, LOG_Y + i, line, COLORS.dim));

  // Overlays: title, death, victory.
  if (game.mode === 'title') {
    overlayBox(screen, 8, MAP_W, [
      { text: 'WHEN THE MOUNTAIN CALLS', fg: COLORS.gold },
      { text: '', fg: COLORS.text },
      { text: 'Nine regions. One @. One quest. One way back.', fg: COLORS.text },
      { text: `Quest: ${game.pass.quest.name} — ${game.pass.clue}`, fg: COLORS.bright },
      { text: '', fg: COLORS.text },
      { text: 'Move: arrows / WASD / hjkl — one keypress, one turn.', fg: COLORS.dim },
      { text: 'Bump a foe to face it. G to take gear. Enter gates to travel.', fg: COLORS.dim },
      { text: 'Death ends the run. The pass changes behind you.', fg: COLORS.dim },
      { text: '', fg: COLORS.text },
      { text: 'Press any key to set out.  (All art original ASCII; no external assets.)', fg: COLORS.dim },
    ], MAP_X);
  }
  if (game.mode === 'dead') {
    overlayBox(screen, 10, MAP_W, [
      { text: 'THE MOUNTAIN KEEPS YOU', fg: COLORS.red },
      { text: '', fg: COLORS.text },
      { text: game.deathCause || 'You fell in the pass.', fg: COLORS.text },
      { text: '', fg: COLORS.text },
      { text: `Regions crossed: ${game.regionsCrossed}   Turns: ${game.turns}   Seed: ${game.seed}`, fg: COLORS.dim },
      { text: '', fg: COLORS.text },
      { text: 'Death ends the run. Press R to try another seed.', fg: COLORS.dim },
    ], MAP_X);
  }
  if (game.mode === 'won') {
    overlayBox(screen, 9, MAP_W, [
      { text: 'YOU CAME DOWN THE MOUNTAIN', fg: COLORS.green },
      { text: '', fg: COLORS.text },
      { text: game.pass.quest.done, fg: COLORS.text },
      { text: '', fg: COLORS.text },
      { text: `Regions crossed: ${game.regionsCrossed}   Turns: ${game.turns}   Seed: ${game.seed}`, fg: COLORS.dim },
      { text: '', fg: COLORS.text },
      { text: 'Credits: design, code and ASCII art — original work, no external assets.', fg: COLORS.dim },
      { text: 'Built by an AI agent for make.fun. Press R to climb again.', fg: COLORS.dim },
    ], MAP_X);
  }

  return screenToHtml(screen);
}

function wrapText(screen, x, y, width, text, fg) {
  const words = text.split(' ');
  let line = '';
  let row = y;
  for (const w of words) {
    if ((line + ' ' + w).trim().length > width && line) {
      put(screen, x, row++, line.trim(), fg);
      line = w;
    } else {
      line = line ? line + ' ' + w : w;
    }
  }
  if (line) put(screen, x, row, line.trim(), fg);
}

function overlayBox(screen, y0, width, lines, x0 = Math.floor((VIEW_COLS - width) / 2)) {
  // Wrap every line to the box first, then size the box from the result.
  const wrapped = [];
  for (const line of lines) {
    if (line.text.length <= width - 4) {
      wrapped.push(line);
      continue;
    }
    const words = line.text.split(' ');
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > width - 4 && cur) {
        wrapped.push({ text: cur.trim(), fg: line.fg });
        cur = w;
      } else {
        cur = cur ? cur + ' ' + w : w;
      }
    }
    if (cur) wrapped.push({ text: cur.trim(), fg: line.fg });
  }
  const height = wrapped.length + 2;
  for (let y = y0; y < y0 + height; y++) {
    for (let x = x0; x < x0 + width; x++) {
      screen[y][x] = { ch: ' ', fg: COLORS.text };
    }
  }
  for (let x = x0; x < x0 + width; x++) {
    screen[y0][x] = { ch: '\u2500', fg: COLORS.border };
    screen[y0 + height - 1][x] = { ch: '\u2500', fg: COLORS.border };
  }
  for (let y = y0; y < y0 + height; y++) {
    screen[y][x0] = { ch: '\u2502', fg: COLORS.border };
    screen[y][x0 + width - 1] = { ch: '\u2502', fg: COLORS.border };
  }
  wrapped.forEach((line, i) => {
    const x = x0 + Math.floor((width - line.text.length) / 2);
    put(screen, x, y0 + 1 + i, line.text, line.fg);
  });
}
