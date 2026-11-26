// Mission 5, Squall Medevac: dusk, rain and a gusting crosswind. Bring the
// island doctor into Gannet Strip before the squall line closes it.
// Twelve minutes on the clock and a quarter tank: no time for a second circuit.

import * as THREE from '../../vendor/three.module.min.js';
import { Mission } from './mission-base.js';
import { landingScore } from '../aircraft/landing-judge.js';
import { clock } from '../hud/units.js';

const LIMIT = 12 * 60;

export class StormMedevac extends Mission {
  constructor(game) {
    super(game, { number: 5, title: 'Squall Medevac' });
    this.weather = 'storm';
    this.landing = null;
  }

  start() {
    const s = this.strip('gannet');
    const f = s.forward;
    const d = s.length / 2 + 3200;
    this.plane.placeInAir(s.x - f.x * d + 180, s.elevation + 260, s.z - f.z * d, s.heading - 4, 46, 0, 0);
    this.plane.fuel *= 0.25;
    this.plane.cargo = 1;
    this.game.rings.group.visible = false;
  }

  update(dt) {
    super.update(dt);
    if (!this.over && !this.landing && this.elapsed > LIMIT) {
      this.finish(false, 'Squall closed the strip', [
        ['Time limit', clock(LIMIT)],
        ['Fuel left', `${Math.round(this.plane.fuel)} L`],
        ['Advice', 'Fly a straight-in approach; there is no time for a circuit'],
      ], 0);
    }
  }

  status() {
    const left = Math.max(0, LIMIT - this.elapsed);
    return [
      `Squall closes the strip in ${clock(left)}`,
      this.landing ? '✓ Down at Gannet Strip' : 'Land on Gannet Strip, runway 30',
      'Crosswind gusting: crab, then kick straight',
    ];
  }

  target() {
    const s = this.strip('gannet');
    return { pos: new THREE.Vector3(s.x, s.elevation + 2, s.z), label: 'GNT 30' };
  }

  onTouchdown(t) {
    if (t.strip && t.strip.id === 'gannet') this.landing = t;
  }

  onStopped() {
    if (!this.landing) return;
    const spare = Math.max(0, LIMIT - this.elapsed);
    this.finish(true, 'Doctor delivered', [
      ['Time to spare', clock(spare)],
      ['Touchdown', `${this.landing.fpm} ft/min, ${this.landing.centre.toFixed(1)} m off line`],
      ['Fuel left', `${Math.round(this.plane.fuel)} L`],
      ['Airframe damage', `${Math.round(this.plane.damage)}%`],
    ], 1200 + Math.round(spare * 2) + landingScore(this.landing) * 2);
  }
}
