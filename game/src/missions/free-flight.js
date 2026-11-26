// Mission 4, Sunset Patrol: free flight with a full tank. Every landing at
// either strip is scored, so it doubles as circuit practice.

import { Mission } from './mission-base.js';
import { landingScore } from '../aircraft/landing-judge.js';

export class FreeFlight extends Mission {
  constructor(game) {
    super(game, { number: 4, title: 'Sunset Patrol' });
    this.best = 0;
    this.count = 0;
  }

  start() {
    this.spawnOnStrip('kestrel', 1);
    this.game.rings.group.visible = true;
    this.game.rings.reset();
  }

  status() {
    return [
      'Free flight around the isles',
      `Landings: ${this.count}  ·  best ${this.best} pts`,
      'Esc for the mission list',
    ];
  }

  onTouchdown(t) {
    if (!t.strip) return;
    this.count += 1;
    this.best = Math.max(this.best, landingScore(t));
  }
}
