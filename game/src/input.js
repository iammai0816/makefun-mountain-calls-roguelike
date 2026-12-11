// Keyboard input for When the Mountain Calls. One keypress, one turn:
// arrows / WASD / hjkl to move, G to take gear, digits to answer a foe,
// R to climb again after the run ends.
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

export function bindInput(game, onChange) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (game.mode === 'title') {
      game.begin();
    } else if (game.mode === 'dead' || game.mode === 'won') {
      if (key === 'r' || key === 'R' || key === 'Enter') game.newGame(game.seed + 1);
    } else if (game.mode === 'encounter') {
      if (key >= '1' && key <= '4') game.answerEncounter(Number(key));
    } else if (game.mode === 'play') {
      if (key === 'g' || key === 'G') game.takeGear();
      else if (MOVES[key]) {
        const [dx, dy] = MOVES[key];
        game.move(dx, dy);
      } else if (key === '.') game.waitTurn();
    } else {
      return;
    }
    event.preventDefault();
    onChange();
  });
}
