// Canyon Courier — boot. Build the game on the page's canvas, apply a
// deterministic screenshot state when one is asked for (?shot=start, play,
// landing or end), and start the loop.

import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  applyShot(game, params);
}

// Left here for debugging in the browser console: window.__game.
window.__game = game;

game.start();
