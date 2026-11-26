// Entry point: builds the game, then runs the frame loop (or one scripted shot).

import { Game } from './game.js';
import { runShot } from './shots.js';

const game = new Game(document.getElementById('world'), document.getElementById('hud'), document.getElementById('app'));
window.kestrel = game;

const shot = new URLSearchParams(location.search).get('shot');
if (shot && runShot(game, shot)) document.body.classList.add('shot');

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!game.frozen) game.update(dt);
  else game.syncView(0);
  game.render();
  frames += 1;
  if (shot && frames === 3) document.title = 'shot-ready';
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
