// Mission 2, Gannet Mail: carry the island post from Kestrel Field over the
// ridge to Gannet Strip and stop on its runway. Fuel is tight if you dawdle.

import * as THREE from '../../vendor/three.module.min.js';
import { Mission } from './mission-base.js';
import { landingScore } from '../aircraft/landing-judge.js';

export class MailRun extends Mission {
  constructor(game) {
    super(game, { number: 2, title: 'Gannet Mail' });
    this.airborne = false;
    this.landing = null;
  }

  start() {
    this.spawnOnStrip('kestrel', 0.5);
    this.plane.cargo = 1;
    this.game.rings.group.visible = false;
  }

  update(dt) {
    super.update(dt);
    if (!this.plane.onGround) this.airborne = true;
    if (this.plane.fuel <= 0 && !this.warned) {
      this.warned = true;
      this.game.hud.flash('ENGINE OUT', 'Out of fuel: glide to a field', '#ff7a5a', 4);
    }
  }

  status() {
    return [
      this.airborne ? '✓ Off the ground at Kestrel' : 'Take off from Kestrel Field',
      this.landing ? '✓ Down at Gannet Strip' : 'Land on Gannet Strip (GNT)',
      this.landing ? 'Brake to a full stop' : 'Cross the ridge eastward',
    ];
  }

  target() {
    const s = this.strip('gannet');
    return { pos: new THREE.Vector3(s.x, s.elevation + 2, s.z), label: 'GNT' };
  }

  onTouchdown(t) {
    if (t.strip && t.strip.id === 'gannet') this.landing = t;
  }

  onStopped() {
    if (!this.landing) return;
    const fuel = Math.round(this.plane.fuel);
    const score = 1500 + landingScore(this.landing) + fuel * 10 - Math.round(this.plane.damage * 10);
    this.finish(true, 'Mail delivered', [
      ['Flight time', `${Math.round(this.elapsed)} s`],
      ['Touchdown', `${this.landing.fpm} ft/min, ${this.landing.centre.toFixed(1)} m off line`],
      ['Fuel left', `${fuel} L`],
      ['Airframe damage', `${Math.round(this.plane.damage)}%`],
    ], score);
  }
}
